import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ShiftSwapList,
  AvailableShifts,
  CreateSwapRequest,
  CreateRosterForm,
  BulkCreateRosterForm,
  AutoGenerateRosterWizard,
  RosterRulesManager,
} from "@/components/roster";
import { RosterCalendar } from "@/components/roster/RosterCalendar";
import { employeesApi, timeSheetApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { useAuth } from "@/providers/auth-provider";
import { Calendar, Loader2, Repeat, Shield, Sparkles, UserCheck, Users } from "lucide-react";

interface EmployeeRecord {
  id: string;
  userId?: string;
  name?: string;
}

interface ShiftRecord {
  id: string;
  name: string;
  isActive?: boolean;
  weekdaySchedule?: Record<string, { clockIn: string; clockOut: string }>;
}

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function mapEmployeeForForm(employee: EmployeeRecord) {
  const nameParts = (employee.name || "Unknown").trim().split(/\s+/);
  return {
    id: employee.userId || employee.id,
    firstName: nameParts[0] || "Unknown",
    lastName: nameParts.slice(1).join(" "),
  };
}

function mapShiftForForm(shift: ShiftRecord) {
  const schedule = shift.weekdaySchedule || {};
  const firstDay =
    WEEKDAYS.find((day) => schedule[day]?.clockIn) || "mon";
  return {
    id: shift.id,
    name: shift.name,
    startTime: schedule[firstDay]?.clockIn || "09:00",
    endTime: schedule[firstDay]?.clockOut || "17:00",
  };
}

export default function RosterPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access } = useAuth();
  const { toast } = useToast();

  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [employees, setEmployees] = useState<
    Array<{ id: string; firstName: string; lastName: string }>
  >([]);
  const [shifts, setShifts] = useState<
    Array<{ id: string; name: string; startTime: string; endTime: string }>
  >([]);

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  const fetchMeta = useCallback(async () => {
    if (!orgId) return;

    setLoadingMeta(true);
    try {
      const [employeesRes, shiftsRes] = await Promise.all([
        employeesApi.list(orgId, 1, 100),
        timeSheetApi.listShifts(orgId),
      ]);

      const employeeRecords: EmployeeRecord[] = employeesRes.data?.data || [];
      setEmployees(employeeRecords.map(mapEmployeeForForm));

      const shiftRecords: ShiftRecord[] = shiftsRes.data?.data || [];
      setShifts(
        shiftRecords
          .filter((shift) => shift.isActive !== false)
          .map(mapShiftForForm),
      );
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          "Failed to load roster setup data",
        variant: "destructive",
      });
    } finally {
      setLoadingMeta(false);
    }
  }, [orgId, toast]);

  useEffect(() => {
    void fetchMeta();
  }, [fetchMeta]);

  const handleRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const adminActions = useMemo(() => {
    if (!orgId || !isAdmin) return null;

    return (
      <>
        <CreateRosterForm
          projectId={orgId}
          employees={employees}
          shifts={shifts}
          onSuccess={handleRefresh}
        />
        <BulkCreateRosterForm
          projectId={orgId}
          employees={employees}
          shifts={shifts}
          onSuccess={handleRefresh}
        />
        <AutoGenerateRosterWizard
          projectId={orgId}
          employees={employees}
          shifts={shifts}
          onSuccess={handleRefresh}
        />
      </>
    );
  }, [orgId, isAdmin, employees, shifts]);

  if (!orgId) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Duty Roster</h1>
          <p className="mt-2 text-muted-foreground">
            Manage shift schedules, roster rules, and shift swaps.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {loadingMeta ? (
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          ) : (
            adminActions
          )}
          <CreateSwapRequest onSuccess={handleRefresh} />
        </div>
      </div>

      <Tabs defaultValue="calendar" className="space-y-6">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 md:grid-cols-6">
          <TabsTrigger value="calendar">
            <Calendar className="mr-2 h-4 w-4" />
            Calendar
          </TabsTrigger>
          {isAdmin && (
            <>
              <TabsTrigger value="create">
                <Users className="mr-2 h-4 w-4" />
                Create
              </TabsTrigger>
              <TabsTrigger value="bulk">
                <Repeat className="mr-2 h-4 w-4" />
                Bulk
              </TabsTrigger>
              <TabsTrigger value="auto">
                <Sparkles className="mr-2 h-4 w-4" />
                Auto
              </TabsTrigger>
              <TabsTrigger value="rules">
                <Shield className="mr-2 h-4 w-4" />
                Rules
              </TabsTrigger>
            </>
          )}
          <TabsTrigger value="swaps">
            <UserCheck className="mr-2 h-4 w-4" />
            Swaps
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar">
          <Card>
            <CardHeader>
              <CardTitle>Shift Calendar</CardTitle>
            </CardHeader>
            <CardContent>
              <RosterCalendar projectId={orgId} key={refreshTrigger} />
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <>
            <TabsContent value="create">
              <Card>
                <CardHeader>
                  <CardTitle>Create Roster Entry</CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingMeta ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading employees and shifts...
                    </div>
                  ) : (
                    <CreateRosterForm
                      projectId={orgId}
                      employees={employees}
                      shifts={shifts}
                      onSuccess={handleRefresh}
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="bulk">
              <Card>
                <CardHeader>
                  <CardTitle>Bulk Roster Creation</CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingMeta ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading employees and shifts...
                    </div>
                  ) : (
                    <BulkCreateRosterForm
                      projectId={orgId}
                      employees={employees}
                      shifts={shifts}
                      onSuccess={handleRefresh}
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="auto">
              <Card>
                <CardHeader>
                  <CardTitle>Automated Monthly Roster</CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingMeta ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading employees and shifts...
                    </div>
                  ) : (
                    <AutoGenerateRosterWizard
                      projectId={orgId}
                      employees={employees}
                      shifts={shifts}
                      onSuccess={handleRefresh}
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="rules">
              <Card>
                <CardHeader>
                  <CardTitle>Roster Rules</CardTitle>
                </CardHeader>
                <CardContent>
                  <RosterRulesManager projectId={orgId} />
                </CardContent>
              </Card>
            </TabsContent>
          </>
        )}

        <TabsContent value="swaps">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Available Shifts</CardTitle>
              </CardHeader>
              <CardContent>
                <AvailableShifts onAccept={handleRefresh} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Swap Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <ShiftSwapList onRefresh={handleRefresh} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
