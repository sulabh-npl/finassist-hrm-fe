import { useEffect, useMemo, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { attendanceApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { useAuth } from "@/providers/auth-provider";
import { Clock3, Loader2, Search } from "lucide-react";

interface AttendanceRecord {
  id: string;
  date: string;
  clockIn?: string;
  clockOut?: string;
  totalHours?: number;
  status: "PRESENT" | "ABSENT" | "HALF_DAY" | "ON_LEAVE";
  source: "BIOMETRIC" | "SYSTEM" | "MANUAL";
  employee?: {
    name: string;
  };
}

interface CurrentAttendance {
  id: string;
  clockIn?: string;
  clockOut?: string;
  date: string;
  expectedAutoCloseAt?: string;
  latestManualClockOutAt?: string;
  sessionStatus?: "OPEN" | "COMPLETE" | "INCOMPLETE";
  sessionSource?: "MANUAL" | "AUTO" | "SYSTEM";
  liveWorkedHours?: number;
  liveOvertimeHours?: number;
}

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  return new Date(value).toLocaleString();
};

const formatTime = (value?: string | null) => {
  if (!value) return "-";
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDuration = (hours?: number) => {
  if (typeof hours !== "number" || Number.isNaN(hours)) return "0h 0m";
  const totalMinutes = Math.max(0, Math.round(hours * 60));
  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${wholeHours}h ${minutes}m`;
};

export default function AttendancePage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access } = useAuth();
  const [view, setView] = useState<"my-records" | "all">("my-records");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [currentAttendance, setCurrentAttendance] =
    useState<CurrentAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<
    "clock-in" | "clock-out" | null
  >(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(10);
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [clockTick, setClockTick] = useState(Date.now());
  const { toast } = useToast();

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  const hasActiveSession = Boolean(
    currentAttendance?.clockIn && !currentAttendance?.clockOut,
  );

  const liveStats = useMemo(() => {
    if (!currentAttendance?.clockIn) {
      return {
        workedHours: 0,
        overtimeHours: 0,
      };
    }

    const workedHours =
      typeof currentAttendance.liveWorkedHours === "number"
        ? currentAttendance.liveWorkedHours
        : (clockTick - new Date(currentAttendance.clockIn).getTime()) /
          (1000 * 60 * 60);

    const overtimeHours = currentAttendance.liveOvertimeHours ?? 0;

    return {
      workedHours: Math.max(0, workedHours),
      overtimeHours: Math.max(0, overtimeHours),
    };
  }, [clockTick, currentAttendance]);

  useEffect(() => {
    const intervalId = window.setInterval(
      () => setClockTick(Date.now()),
      30000,
    );
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    fetchPageData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, view, orgId, searchQuery, dateFilter, statusFilter, sourceFilter]);

  const buildFilters = () => {
    const filters: Record<string, string> = {};

    if (view === "my-records") {
      if (dateFilter) {
        const dateObj = new Date(dateFilter);
        filters.dateFrom = dateObj.toISOString();
        const endOfDay = new Date(dateObj);
        endOfDay.setHours(23, 59, 59, 999);
        filters.dateTo = endOfDay.toISOString();
      }
    } else if (searchQuery) {
      filters.search = searchQuery;
    }

    if (statusFilter) filters.status = statusFilter;
    if (sourceFilter) filters.source = sourceFilter;

    return filters;
  };

  const fetchPageData = async () => {
    try {
      setLoading(true);
      const [currentRes, recordsRes] = await Promise.allSettled([
        attendanceApi.getCurrent(orgId!),
        view === "my-records"
          ? attendanceApi.getMyRecords(orgId!, buildFilters())
          : attendanceApi.list(orgId!, page, limit, buildFilters()),
      ]);

      if (currentRes.status === "fulfilled" && currentRes.value.data.success) {
        setCurrentAttendance(currentRes.value.data.data);
      }

      if (recordsRes.status === "fulfilled" && recordsRes.value.data.success) {
        setRecords(recordsRes.value.data.data);
        setTotal(
          recordsRes.value.data.pagination?.total ??
            recordsRes.value.data.data.length ??
            0,
        );
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to fetch attendance data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClockIn = async () => {
    try {
      setActionLoading("clock-in");
      const response = await attendanceApi.clockIn(orgId!, {
        source: "SYSTEM",
      });
      if (response.data.success) {
        toast({
          title: "Clocked in",
          description: "Your attendance session started.",
        });
        await fetchPageData();
      }
    } catch (error: any) {
      toast({
        title: "Clock-in failed",
        description:
          error.response?.data?.message || "Unable to clock in right now",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleClockOut = async () => {
    try {
      setActionLoading("clock-out");
      const response = await attendanceApi.clockOut(orgId!, {
        source: "SYSTEM",
      });
      if (response.data.success) {
        toast({
          title: "Clocked out",
          description: "Your attendance session was closed.",
        });
        await fetchPageData();
      }
    } catch (error: any) {
      toast({
        title: "Clock-out failed",
        description:
          error.response?.data?.message || "Unable to clock out right now",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const getStatusBadge = (status: string) => {
    const styles = {
      PRESENT: "bg-emerald-100 text-emerald-800",
      ABSENT: "bg-rose-100 text-rose-800",
      HALF_DAY: "bg-amber-100 text-amber-800",
      ON_LEAVE: "bg-sky-100 text-sky-800",
    };

    return (
      styles[status as keyof typeof styles] || "bg-slate-100 text-slate-700"
    );
  };

  const resetFilters = () => {
    setSearchQuery("");
    setDateFilter("");
    setStatusFilter("");
    setSourceFilter("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Attendance</h1>
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={handleClockIn}
            disabled={loading || actionLoading !== null || hasActiveSession}
            className="min-w-36 bg-emerald-500 text-emerald-950 hover:bg-emerald-400"
          >
            {actionLoading === "clock-in" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Clock3 className="mr-2 h-4 w-4" />
            )}
            Clock In
          </Button>
          <Button
            onClick={handleClockOut}
            disabled={loading || actionLoading !== null || !hasActiveSession}
            variant="outline"
            className="min-w-36"
          >
            {actionLoading === "clock-out" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Clock3 className="mr-2 h-4 w-4" />
            )}
            Clock Out
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Status</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {hasActiveSession ? "Active" : "Idle"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {hasActiveSession
              ? "Your session is running"
              : "No active session right now"}
          </p>
        </div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Worked Today</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {formatDuration(liveStats.workedHours)}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Live from your active session
          </p>
        </div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Overtime</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {formatDuration(liveStats.overtimeHours)}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Automatically capped by shift policy
          </p>
        </div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Current Session</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {currentAttendance ? formatTime(currentAttendance.clockIn) : "-"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Clock-in time for the open session
          </p>
        </div>
      </div>

      <div className="rounded-2xl border bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Current Session
            </h2>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${hasActiveSession ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`}
          >
            {hasActiveSession ? "Open" : "Closed"}
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Clock In
            </p>
            <p className="mt-2 text-sm font-medium text-slate-900">
              {currentAttendance
                ? formatDateTime(currentAttendance.clockIn)
                : "No active session"}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Clock Out
            </p>
            <p className="mt-2 text-sm font-medium text-slate-900">
              {currentAttendance
                ? formatDateTime(currentAttendance.clockOut)
                : "-"}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Cutoff
            </p>
            <p className="mt-2 text-sm font-medium text-slate-900">
              {currentAttendance?.latestManualClockOutAt
                ? formatDateTime(currentAttendance.latestManualClockOutAt)
                : "-"}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Auto-close
            </p>
            <p className="mt-2 text-sm font-medium text-slate-900">
              {currentAttendance?.expectedAutoCloseAt
                ? formatDateTime(currentAttendance.expectedAutoCloseAt)
                : "-"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        <button
          onClick={() => {
            setView("my-records");
            setPage(1);
          }}
          className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
            view === "my-records"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          My Records
        </button>
        {isAdmin && (
          <button
            onClick={() => {
              setView("all");
              setPage(1);
            }}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              view === "all"
                ? "border-slate-900 text-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            All Records
          </button>
        )}
      </div>

      <div className="rounded-2xl border bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative w-full md:max-w-xs">
            {view === "my-records" ? (
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                className="pl-4 w-full"
              />
            ) : (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Search by employee name..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  className="pl-10 w-full"
                />
              </div>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            <option value="">All Status</option>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="HALF_DAY">Half Day</option>
            <option value="ON_LEAVE">On Leave</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            <option value="">All Sources</option>
            <option value="BIOMETRIC">Biometric</option>
            <option value="SYSTEM">System</option>
            <option value="MANUAL">Manual</option>
          </select>

          {(searchQuery || dateFilter || statusFilter || sourceFilter) && (
            <Button variant="outline" onClick={resetFilters}>
              Clear Filters
            </Button>
          )}
        </div>

        {(searchQuery || dateFilter || statusFilter || sourceFilter) && (
          <p className="text-sm text-slate-500">
            Showing {records.length} result{records.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border bg-white py-16 shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-slate-500" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-slate-50 text-slate-600">
                <tr>
                  {view === "all" && (
                    <th className="px-6 py-3 text-left font-semibold">
                      Employee
                    </th>
                  )}
                  <th className="px-6 py-3 text-left font-semibold">Date</th>
                  <th className="px-6 py-3 text-left font-semibold">
                    Clock In
                  </th>
                  <th className="px-6 py-3 text-left font-semibold">
                    Clock Out
                  </th>
                  <th className="px-6 py-3 text-left font-semibold">Hours</th>
                  <th className="px-6 py-3 text-left font-semibold">Status</th>
                  <th className="px-6 py-3 text-left font-semibold">Source</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr
                    key={record.id}
                    className="border-b last:border-b-0 hover:bg-slate-50/60"
                  >
                    {view === "all" && (
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {record.employee?.name || "-"}
                      </td>
                    )}
                    <td className="px-6 py-4 text-slate-700">
                      {new Date(record.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {formatTime(record.clockIn)}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {formatTime(record.clockOut)}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {(record.totalHours || 0).toFixed(1)} hrs
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadge(record.status)}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {record.source}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {records.length === 0 && (
            <div className="px-6 py-10 text-center text-slate-500">
              {searchQuery || dateFilter || statusFilter || sourceFilter
                ? "No records match your filters"
                : "No attendance records found"}
            </div>
          )}
        </div>
      )}

      {view === "all" && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-500">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}


