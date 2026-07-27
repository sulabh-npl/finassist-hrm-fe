import { useEffect, useState, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Filter,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { rosterApi } from "@/utils/hrmApi";
import type { DutyRoster, ShiftType } from "@/types/roster";

// Shift color configuration
const SHIFT_COLORS: Record<
  ShiftType,
  { bg: string; text: string; border: string }
> = {
  MORNING: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  AFTERNOON: {
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-200",
  },
  EVENING: {
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
  },
  NIGHT: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
  },
  GRAVEYARD: {
    bg: "bg-gray-50",
    text: "text-gray-700",
    border: "border-gray-200",
  },
};

interface RosterCalendarProps {
  projectId: string;
  onRosterClick?: (roster: DutyRoster) => void;
  defaultDate?: Date;
}

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  rosters: DutyRoster[];
}

interface FilterState {
  departmentId: string;
  employeeId: string;
  shiftType: ShiftType | "";
}

export function RosterCalendar({
  projectId,
  onRosterClick,
  defaultDate = new Date(),
}: RosterCalendarProps) {
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(defaultDate);
  const [rosters, setRosters] = useState<DutyRoster[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRoster, setSelectedRoster] = useState<DutyRoster | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    departmentId: "",
    employeeId: "",
    shiftType: "",
  });

  // Get unique departments and employees from rosters
  const { departments, employees } = useMemo(() => {
    const deptMap = new Map<string, string>();
    const empMap = new Map<string, { name: string; departmentId: string }>();

    rosters.forEach((roster: DutyRoster) => {
      if (roster.employee?.departmentId) {
        deptMap.set(roster.employee.departmentId, roster.employee.departmentId);
      }
      if (roster.userId && roster.employee?.name) {
        empMap.set(roster.userId, {
          name: roster.employee.name,
          departmentId: roster.employee.departmentId || "",
        });
      }
    });

    return {
      departments: Array.from(deptMap.keys()),
      employees: Array.from(empMap.entries()).map(([id, info]) => ({
        id,
        name: info.name,
        departmentId: info.departmentId,
      })),
    };
  }, [rosters]);

  // Calculate calendar days
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - startDate.getDay()); // Start from Sunday

    const days: CalendarDay[] = [];
    const currentDay = new Date(startDate);

    // Generate 6 weeks (42 days) to fill the calendar grid
    for (let i = 0; i < 42; i++) {
      const dateStr = formatDateForAPI(currentDay);
      const dayRosters = rosters.filter((roster: DutyRoster) => {
        const rosterDate = formatDateForAPI(new Date(roster.date));
        return rosterDate === dateStr;
      });

      days.push({
        date: new Date(currentDay),
        isCurrentMonth: currentDay.getMonth() === month,
        rosters: dayRosters,
      });

      currentDay.setDate(currentDay.getDate() + 1);
    }

    return days;
  }, [currentDate, rosters]);

  // Fetch rosters for the current month
  useEffect(() => {
    fetchRosters();
  }, [currentDate, projectId]);

  const fetchRosters = async () => {
    try {
      setLoading(true);
      setError(null);

      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const startDate = new Date(year, month, 1);
      const endDate = new Date(year, month + 1, 0);

      // Fetch rosters for the entire month
      const response = await rosterApi.list(projectId, {
        startDate: formatDateForAPI(startDate),
        endDate: formatDateForAPI(endDate),
        limit: 100,
      });

      setRosters(response.data?.data || response.data?.rosters || []);
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || "Failed to load rosters";
      setError(errorMsg);
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Update calendar days with filtered rosters
  const displayCalendarDays = useMemo(() => {
    return calendarDays.map((day: CalendarDay) => ({
      ...day,
      rosters: day.rosters.filter((roster: DutyRoster) => {
        if (
          filters.departmentId &&
          roster.employee?.departmentId !== filters.departmentId
        ) {
          return false;
        }
        if (filters.employeeId && roster.userId !== filters.employeeId) {
          return false;
        }
        if (filters.shiftType && roster.shiftType !== filters.shiftType) {
          return false;
        }
        return true;
      }),
    }));
  }, [calendarDays, filters]);

  const handlePreviousMonth = () => {
    setCurrentDate(
      (prev: Date) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
    );
  };

  const handleNextMonth = () => {
    setCurrentDate(
      (prev: Date) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
    );
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleRosterClick = (roster: DutyRoster) => {
    setSelectedRoster(roster);
    if (onRosterClick) {
      onRosterClick(roster);
    }
  };

  const handleClearFilters = () => {
    setFilters({
      departmentId: "",
      employeeId: "",
      shiftType: "",
    });
  };

  const hasActiveFilters =
    filters.departmentId || filters.employeeId || filters.shiftType;

  return (
    <div className="space-y-4">
      {/* Calendar Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <CardTitle className="text-2xl font-bold">
                {currentDate.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={handleToday}
                className="hidden sm:inline-flex"
              >
                Today
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePreviousMonth}
                disabled={loading}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNextMonth}
                disabled={loading}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant={hasActiveFilters ? "default" : "outline"}
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="ml-2"
              >
                <Filter className="mr-2 h-4 w-4" />
                Filters
                {hasActiveFilters && (
                  <Badge variant="secondary" className="ml-2">
                    {
                      [
                        filters.departmentId,
                        filters.employeeId,
                        filters.shiftType,
                      ].filter(Boolean).length
                    }
                  </Badge>
                )}
              </Button>
            </div>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className="mt-4 space-y-3 rounded-lg border bg-muted/50 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Filters</h3>
                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearFilters}
                  >
                    <X className="mr-1 h-3 w-3" />
                    Clear All
                  </Button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {/* Department Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Department
                  </label>
                  <Select
                    value={filters.departmentId}
                    onValueChange={(value: string) =>
                      setFilters((prev: FilterState) => ({
                        ...prev,
                        departmentId: value,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All departments" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All departments</SelectItem>
                      {departments.map((deptId: string) => (
                        <SelectItem key={deptId} value={deptId}>
                          {deptId}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Employee Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Employee
                  </label>
                  <Select
                    value={filters.employeeId}
                    onValueChange={(value: string) =>
                      setFilters((prev: FilterState) => ({
                        ...prev,
                        employeeId: value,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All employees" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All employees</SelectItem>
                      {employees.map((emp: { id: string; name: string }) => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Shift Type Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Shift Type
                  </label>
                  <Select
                    value={filters.shiftType}
                    onValueChange={(value: string) =>
                      setFilters((prev: FilterState) => ({
                        ...prev,
                        shiftType: value as ShiftType | "",
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All shifts" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All shifts</SelectItem>
                      <SelectItem value="MORNING">Morning</SelectItem>
                      <SelectItem value="AFTERNOON">Afternoon</SelectItem>
                      <SelectItem value="EVENING">Evening</SelectItem>
                      <SelectItem value="NIGHT">Night</SelectItem>
                      <SelectItem value="GRAVEYARD">Graveyard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Shift Legend */}
          <div className="mt-4 flex flex-wrap gap-2">
            {(Object.keys(SHIFT_COLORS) as ShiftType[]).map((shiftType) => (
              <div key={shiftType} className="flex items-center gap-2">
                <div
                  className={`h-3 w-3 rounded-full ${SHIFT_COLORS[shiftType].bg} border-2 ${SHIFT_COLORS[shiftType].border}`}
                />
                <span className="text-xs text-muted-foreground">
                  {shiftType.charAt(0) + shiftType.slice(1).toLowerCase()}
                </span>
              </div>
            ))}
          </div>
        </CardHeader>

        <CardContent>
          {/* Error State */}
          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchRosters}
                className="ml-auto"
              >
                Retry
              </Button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="space-y-4">
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 42 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            </div>
          )}

          {/* Calendar Grid */}
          {!loading && (
            <div className="overflow-x-auto">
              {/* Weekday Headers */}
              <div className="mb-2 grid grid-cols-7 gap-2">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                  (day: string) => (
                    <div
                      key={day}
                      className="text-center text-xs font-semibold text-muted-foreground"
                    >
                      {day}
                    </div>
                  ),
                )}
              </div>

              {/* Calendar Days */}
              <div className="grid grid-cols-7 gap-2">
                {displayCalendarDays.map((day: CalendarDay, index: number) => (
                  <CalendarDayCell
                    key={index}
                    day={day}
                    onRosterClick={handleRosterClick}
                  />
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Roster Detail Dialog */}
      <Dialog
        open={!!selectedRoster}
        onOpenChange={() => setSelectedRoster(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Shift Details</DialogTitle>
            <DialogDescription>
              {selectedRoster &&
                new Date(selectedRoster.date).toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
            </DialogDescription>
          </DialogHeader>
          {selectedRoster && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Employee
                  </label>
                  <p className="text-lg font-semibold">
                    {selectedRoster.employee?.name || "N/A"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {selectedRoster.employee?.jobTitle || ""}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Shift Type
                  </label>
                  <div className="mt-1">
                    <Badge
                      className={`${SHIFT_COLORS[selectedRoster.shiftType].bg} ${SHIFT_COLORS[selectedRoster.shiftType].text} border-2 ${SHIFT_COLORS[selectedRoster.shiftType].border}`}
                    >
                      {selectedRoster.shiftType}
                    </Badge>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Start Time
                  </label>
                  <p className="text-base">
                    {new Date(selectedRoster.startDateTime).toLocaleString(
                      "en-US",
                      {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      },
                    )}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    End Time
                  </label>
                  <p className="text-base">
                    {new Date(selectedRoster.endDateTime).toLocaleString(
                      "en-US",
                      {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      },
                    )}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Status
                  </label>
                  <div className="mt-1">
                    <Badge variant="outline">{selectedRoster.status}</Badge>
                  </div>
                </div>
                {selectedRoster.shift?.name && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">
                      Shift Name
                    </label>
                    <p className="text-base">{selectedRoster.shift.name}</p>
                  </div>
                )}
              </div>
              {selectedRoster.notes && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Notes
                  </label>
                  <p className="mt-1 rounded-lg border bg-muted/50 p-3 text-sm">
                    {selectedRoster.notes}
                  </p>
                </div>
              )}
              {selectedRoster.swapRequests &&
                selectedRoster.swapRequests.length > 0 && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">
                      Swap Requests
                    </label>
                    <div className="mt-2 space-y-2">
                      {selectedRoster.swapRequests.map((swap: any) => (
                        <div
                          key={swap.id}
                          className="rounded-lg border bg-muted/50 p-3"
                        >
                          <div className="flex items-center justify-between">
                            <Badge variant="outline">{swap.status}</Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(swap.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          {swap.reason && (
                            <p className="mt-2 text-sm">{swap.reason}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Calendar Day Cell Component
function CalendarDayCell({
  day,
  onRosterClick,
}: {
  day: CalendarDay;
  onRosterClick: (roster: DutyRoster) => void;
}) {
  const isToday = isSameDay(day.date, new Date());

  return (
    <div
      className={`min-h-24 rounded-lg border-2 p-2 transition-colors ${
        !day.isCurrentMonth
          ? "bg-muted/30 text-muted-foreground"
          : "bg-background hover:bg-muted/50"
      } ${isToday ? "border-primary shadow-sm" : "border-border"}`}
    >
      <div className="mb-1 flex items-center justify-between">
        <span
          className={`text-sm font-medium ${
            isToday
              ? "flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground"
              : ""
          }`}
        >
          {day.date.getDate()}
        </span>
        {day.rosters.length > 0 && (
          <Badge variant="secondary" className="h-5 text-xs">
            {day.rosters.length}
          </Badge>
        )}
      </div>
      <div className="space-y-1">
        {day.rosters.slice(0, 3).map((roster) => (
          <button
            key={roster.id}
            onClick={() => onRosterClick(roster)}
            className={`w-full rounded px-1.5 py-1 text-left text-xs transition-all hover:shadow-sm ${
              SHIFT_COLORS[roster.shiftType].bg
            } ${SHIFT_COLORS[roster.shiftType].text} border ${
              SHIFT_COLORS[roster.shiftType].border
            }`}
          >
            <div className="truncate font-medium">
              {roster.employee?.name || "Unknown"}
            </div>
            <div className="truncate text-[10px] opacity-75">
              {roster.shiftType}
            </div>
          </button>
        ))}
        {day.rosters.length > 3 && (
          <div className="text-center text-xs text-muted-foreground">
            +{day.rosters.length - 3} more
          </div>
        )}
      </div>
    </div>
  );
}

// Helper Functions
function formatDateForAPI(date: Date): string {
  return date.toISOString().split("T")[0];
}

function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}
