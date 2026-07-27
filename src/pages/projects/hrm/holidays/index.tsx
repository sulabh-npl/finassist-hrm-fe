import { useEffect, useMemo, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { timeSheetApi } from "@/utils/hrmApi";
import { convertAdToBs, convertBsToAd } from "@/utils/bs-ad-conversion";

type Holiday = {
  id: string;
  title: string;
  bsYear: number;
  bsMonth: number;
  bsDay: number;
  adDate: string;
};

const nepaliMonthNames = [
  "Baisakh",
  "Jestha",
  "Ashadh",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
];

function formatBsDate(bsYear: number, bsMonth: number, bsDay: number) {
  const monthName = nepaliMonthNames[bsMonth - 1] || `Month ${bsMonth}`;
  return `${monthName} ${bsDay}, ${bsYear}`;
}

function getValidBsDays(bsYear: number, bsMonth: number) {
  return Array.from({ length: 32 }, (_, index) => index + 1).filter((day) => {
    const ad = convertBsToAd(bsYear, bsMonth, day);
    const roundTrip = convertAdToBs(ad.year, ad.month, ad.day);

    return (
      roundTrip.year === bsYear &&
      roundTrip.month === bsMonth &&
      roundTrip.day === day
    );
  });
}

export default function HolidaysPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access } = useAuth();
  const { toast } = useToast();

  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    bsYear: new Date().getFullYear() + 57,
    bsMonth: 1,
    bsDay: 1,
  });

  const currentBsDate = useMemo(() => {
    const today = new Date();
    return convertAdToBs(
      today.getFullYear(),
      today.getMonth() + 1,
      today.getDate(),
    );
  }, []);

  const validDays = useMemo(
    () => getValidBsDays(form.bsYear, form.bsMonth),
    [form.bsYear, form.bsMonth],
  );

  const firstWeekday = useMemo(() => {
    const ad = convertBsToAd(form.bsYear, form.bsMonth, 1);
    return new Date(ad.year, ad.month - 1, ad.day).getDay();
  }, [form.bsYear, form.bsMonth]);

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  const fetchData = async () => {
    if (!orgId) return;

    try {
      setLoading(true);
      const response = await timeSheetApi.listHolidays(orgId);
      setHolidays(response.data.data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to fetch holidays",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [orgId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;

    try {
      setSaving(true);
      const ad = convertBsToAd(form.bsYear, form.bsMonth, form.bsDay);
      const adDate = `${ad.year}-${String(ad.month).padStart(2, "0")}-${String(ad.day).padStart(2, "0")}`;

      await timeSheetApi.createHoliday(orgId, {
        ...form,
        adDate,
      });

      toast({ title: "Success", description: "Holiday created" });
      setForm({ ...form, title: "" });
      await fetchData();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to create holiday",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!orgId) return;

    try {
      await timeSheetApi.deleteHoliday(orgId, id);
      await fetchData();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to delete holiday",
        variant: "destructive",
      });
    }
  };

  const changeBsMonth = (delta: number) => {
    setForm((prev) => {
      const nextMonth = prev.bsMonth + delta;

      if (nextMonth < 1) {
        return { ...prev, bsYear: prev.bsYear - 1, bsMonth: 12, bsDay: 1 };
      }

      if (nextMonth > 12) {
        return { ...prev, bsYear: prev.bsYear + 1, bsMonth: 1, bsDay: 1 };
      }

      return { ...prev, bsMonth: nextMonth, bsDay: 1 };
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Holidays</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage holidays using Nepali date (BS). AD date is auto-derived.
        </p>
      </div>

      {isAdmin && (
        <form
          onSubmit={handleCreate}
          className="border rounded-lg p-4 bg-white space-y-3"
        >
          <h2 className="font-semibold">Add Holiday</h2>
          <div>
            <label className="text-sm font-medium">Title</label>
            <Input
              value={form.title}
              onChange={(e) =>
                setForm((p) => ({ ...p, title: e.target.value }))
              }
              placeholder="Festival / Event"
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium">Nepali Date</label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="mt-1 w-full justify-start gap-2"
                >
                  <CalendarIcon className="h-4 w-4" />
                  BS {formatBsDate(form.bsYear, form.bsMonth, form.bsDay)}
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-[320px] p-3" align="start">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => changeBsMonth(-1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>

                    <div className="text-center">
                      <p className="text-sm font-semibold">
                        {nepaliMonthNames[form.bsMonth - 1]}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        BS {form.bsYear}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => changeBsMonth(1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
                    {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                      <div key={day}>{day}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: firstWeekday }).map((_, index) => (
                      <div key={`empty-${index}`} className="h-8 rounded-md" />
                    ))}
                    {validDays.map((day) => {
                      const isSelected = form.bsDay === day;
                      const isToday =
                        currentBsDate.year === form.bsYear &&
                        currentBsDate.month === form.bsMonth &&
                        currentBsDate.day === day;

                      return (
                        <Button
                          key={day}
                          type="button"
                          variant={isSelected ? "default" : "ghost"}
                          className={
                            "h-8 px-0 text-sm" +
                            (isToday && !isSelected
                              ? " ring-1 ring-primary"
                              : "")
                          }
                          onClick={() => {
                            setForm((prev) => ({ ...prev, bsDay: day }));
                            setCalendarOpen(false);
                          }}
                        >
                          {day}
                        </Button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Today: BS {currentBsDate.year}-{currentBsDate.month}-
                      {currentBsDate.day}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          bsYear: currentBsDate.year,
                          bsMonth: currentBsDate.month,
                          bsDay: currentBsDate.day,
                        }))
                      }
                    >
                      Use today
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Holiday"}
          </Button>
        </form>
      )}

      <div className="border rounded-lg bg-white overflow-hidden">
        <div className="px-4 py-3 border-b">
          <h2 className="font-semibold">Holiday List</h2>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading...</div>
        ) : holidays.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">
            No holidays found
          </div>
        ) : (
          <div className="divide-y">
            {holidays.map((holiday) => (
              <div
                key={holiday.id}
                className="px-4 py-3 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground mr-2" />
                    <p className="font-medium">{holiday.title}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    BS{" "}
                    {formatBsDate(
                      holiday.bsYear,
                      holiday.bsMonth,
                      holiday.bsDay,
                    )}
                  </p>
                </div>
                {isAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(holiday.id)}
                  >
                    Delete
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


