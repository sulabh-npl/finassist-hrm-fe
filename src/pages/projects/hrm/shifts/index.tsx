import { useEffect, useMemo, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { timeSheetApi } from "@/utils/hrmApi";

type Shift = {
  id: string;
  name: string;
  isActive: boolean;
  weekdaySchedule: Record<string, { clockIn: string; clockOut: string }>;
  earlyClockInMinutes?: number;
  lateClockInMinutes?: number;
  maxOvertimeMinutesPerDay?: number;
  maxShiftDurationHours?: number;
};

const weekdays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export default function ShiftsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access } = useAuth();
  const { toast } = useToast();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [activeToggleId, setActiveToggleId] = useState<string | null>(null);
  const [editingShiftId, setEditingShiftId] = useState<string | null>(null);

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("Day");
  const [schedule, setSchedule] = useState<
    Record<string, { clockIn: string; clockOut: string }>
  >(
    weekdays.reduce(
      (acc, day) => ({
        ...acc,
        [day]: { clockIn: "09:00", clockOut: "17:00" },
      }),
      {},
    ),
  );
  const [earlyClockInMinutes, setEarlyClockInMinutes] = useState(120);
  const [lateClockInMinutes, setLateClockInMinutes] = useState(0);
  const [maxOvertimeMinutesPerDay, setMaxOvertimeMinutesPerDay] = useState(240);
  const [maxShiftDurationHours, setMaxShiftDurationHours] = useState(16);

  const buildDefaultSchedule = () =>
    weekdays.reduce(
      (acc, day) => ({
        ...acc,
        [day]: { clockIn: "09:00", clockOut: "17:00" },
      }),
      {},
    );

  const resetForm = () => {
    setName("Day");
    setSchedule(buildDefaultSchedule());
    setEarlyClockInMinutes(120);
    setLateClockInMinutes(0);
    setMaxOvertimeMinutesPerDay(240);
    setMaxShiftDurationHours(16);
    setEditingShiftId(null);
  };

  const openCreateForm = () => {
    resetForm();
    setShowCreateForm(true);
  };

  const openEditForm = (shift: Shift) => {
    setEditingShiftId(shift.id);
    setName(shift.name);
    setSchedule(
      weekdays.reduce(
        (acc, day) => ({
          ...acc,
          [day]: shift.weekdaySchedule?.[day] || {
            clockIn: "09:00",
            clockOut: "17:00",
          },
        }),
        {},
      ),
    );
    setEarlyClockInMinutes(shift.earlyClockInMinutes ?? 120);
    setLateClockInMinutes(shift.lateClockInMinutes ?? 0);
    setMaxOvertimeMinutesPerDay(shift.maxOvertimeMinutesPerDay ?? 240);
    setMaxShiftDurationHours(shift.maxShiftDurationHours ?? 16);
    setShowCreateForm(true);
  };

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  const activeShifts = useMemo(
    () => shifts.filter((s) => s.isActive),
    [shifts],
  );

  useEffect(() => {
    if (!showCreateForm) return;

    const element = document.getElementById("create-shift-form");
    element?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [showCreateForm]);

  const fetchShifts = async () => {
    if (!orgId) return;
    try {
      setLoading(true);
      const response = await timeSheetApi.listShifts(orgId);
      setShifts(response.data.data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to fetch shifts",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShifts();
  }, [orgId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;

    try {
      setCreateLoading(true);
      const currentActiveState =
        editingShiftId != null
          ? (shifts.find((shift) => shift.id === editingShiftId)?.isActive ??
            true)
          : true;
      const payload = {
        name,
        weekdaySchedule: schedule,
        earlyClockInMinutes,
        lateClockInMinutes,
        maxOvertimeMinutesPerDay,
        maxShiftDurationHours,
        isActive: currentActiveState,
      };

      if (editingShiftId) {
        await timeSheetApi.updateShift(orgId, editingShiftId, payload);
        toast({ title: "Success", description: "Shift updated" });
      } else {
        await timeSheetApi.createShift(orgId, payload);
        toast({ title: "Success", description: "Shift created" });
      }

      await fetchShifts();
      resetForm();
      setShowCreateForm(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          (editingShiftId
            ? "Failed to update shift"
            : "Failed to create shift"),
        variant: "destructive",
      });
    } finally {
      setCreateLoading(false);
    }
  };

  const toggleShiftStatus = async (shift: Shift) => {
    if (!orgId) return;

    try {
      setActiveToggleId(shift.id);
      await timeSheetApi.updateShift(orgId, shift.id, {
        isActive: !shift.isActive,
      });
      await fetchShifts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to update shift",
        variant: "destructive",
      });
    } finally {
      setActiveToggleId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">Shifts</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage weekly shift schedules (clock in / clock out for each
            weekday).
          </p>
        </div>

        {isAdmin && <Button onClick={openCreateForm}>Create Shift</Button>}
      </div>

      <div className="border rounded-lg overflow-hidden bg-white">
        <div className="px-4 py-3 border-b flex justify-between items-center">
          <h2 className="font-semibold">Existing Shifts</h2>
          <span className="text-xs text-muted-foreground">
            Active: {activeShifts.length}
          </span>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading...</div>
        ) : shifts.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">
            No shifts found
          </div>
        ) : (
          <div className="divide-y">
            {shifts.map((shift) => (
              <div key={shift.id} className="p-4">
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <p className="font-medium">{shift.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {shift.isActive ? "Active" : "Inactive"}
                    </p>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditForm(shift)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleShiftStatus(shift)}
                        disabled={activeToggleId === shift.id}
                      >
                        {activeToggleId === shift.id ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {shift.isActive ? "Deactivating" : "Activating"}
                          </>
                        ) : shift.isActive ? (
                          "Deactivate"
                        ) : (
                          "Activate"
                        )}
                      </Button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                  {weekdays.map((day) => {
                    const s = shift.weekdaySchedule?.[day];
                    if (!s) return null;
                    return (
                      <div key={day} className="bg-gray-50 rounded px-2 py-1">
                        <span className="font-medium uppercase">{day}</span>:{" "}
                        {s.clockIn} - {s.clockOut}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 pt-3 border-t grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                  <div className="bg-blue-50 rounded px-2 py-1">
                    <span className="font-medium text-blue-700">
                      Early Clock-in:
                    </span>
                    <p>{shift.earlyClockInMinutes ?? "—"} min</p>
                  </div>
                  <div className="bg-blue-50 rounded px-2 py-1">
                    <span className="font-medium text-blue-700">
                      Late Clock-in:
                    </span>
                    <p>{shift.lateClockInMinutes ?? "—"} min</p>
                  </div>
                  <div className="bg-amber-50 rounded px-2 py-1">
                    <span className="font-medium text-amber-700">
                      Max Overtime:
                    </span>
                    <p>{shift.maxOvertimeMinutesPerDay ?? "—"} min</p>
                  </div>
                  <div className="bg-amber-50 rounded px-2 py-1">
                    <span className="font-medium text-amber-700">
                      Max Duration:
                    </span>
                    <p>{shift.maxShiftDurationHours ?? "—"} hrs</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isAdmin && showCreateForm && (
        <div
          id="create-shift-form"
          className="border rounded-lg bg-white p-4 space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold text-lg">
                {editingShiftId ? "Edit Shift" : "Create Shift"}
              </h2>
              <p className="text-sm text-muted-foreground">
                Define a weekly schedule for this shift.
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => {
                setShowCreateForm(false);
                resetForm();
              }}
            >
              Hide
            </Button>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Shift Name</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Day / Night / Custom"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {weekdays.map((day) => (
                <div key={day} className="border rounded-md p-3">
                  <p className="text-sm font-medium uppercase mb-2">{day}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="time"
                      value={schedule[day]?.clockIn || ""}
                      onChange={(e) =>
                        setSchedule((prev) => ({
                          ...prev,
                          [day]: {
                            ...(prev[day] || { clockOut: "" }),
                            clockIn: e.target.value,
                          },
                        }))
                      }
                      required
                    />
                    <Input
                      type="time"
                      value={schedule[day]?.clockOut || ""}
                      onChange={(e) =>
                        setSchedule((prev) => ({
                          ...prev,
                          [day]: {
                            ...(prev[day] || { clockIn: "" }),
                            clockOut: e.target.value,
                          },
                        }))
                      }
                      required
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium mb-3">
                Clock-in/Out Settings
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">
                    Early Clock-in (minutes)
                  </label>
                  <Input
                    type="text"
                    value={earlyClockInMinutes}
                    onChange={(e) =>
                      setEarlyClockInMinutes(
                        Math.max(0, parseInt(e.target.value) || 0),
                      )
                    }
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Allow clock-in before shift start
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Late Clock-in (minutes)
                  </label>
                  <Input
                    type="text"
                    value={lateClockInMinutes}
                    onChange={(e) =>
                      setLateClockInMinutes(
                        Math.max(0, parseInt(e.target.value) || 0),
                      )
                    }
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Allow late clock-in after shift start
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium mb-3">Overtime Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">
                    Max Overtime Per Day (minutes)
                  </label>
                  <Input
                    type="text"
                    value={maxOvertimeMinutesPerDay}
                    onChange={(e) =>
                      setMaxOvertimeMinutesPerDay(
                        Math.max(0, parseInt(e.target.value) || 0),
                      )
                    }
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Cap on daily overtime
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Max Shift Duration (hours)
                  </label>
                  <Input
                    type="text"
                    value={maxShiftDurationHours}
                    onChange={(e) =>
                      setMaxShiftDurationHours(
                        Math.max(0, parseFloat(e.target.value) || 0),
                      )
                    }
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Maximum continuous work duration
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createLoading}>
                {createLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingShiftId ? (
                  "Update Shift"
                ) : (
                  "Save Shift"
                )}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}


