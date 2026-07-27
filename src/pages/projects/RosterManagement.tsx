import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RosterCalendar } from "@/components/roster/RosterCalendar";
import { ShiftSwapList, AvailableShifts } from "@/components/roster";
import CreateRosterForm from "@/components/roster/CreateRosterForm";
import BulkCreateRosterForm from "@/components/roster/BulkCreateRosterForm";
import RosterRulesManager from "@/components/roster/RosterRulesManager";
import { employeesApi, timeSheetApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Loader2, Repeat, Shield, UserCheck, Users } from "lucide-react";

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

export function RosterManagement() {
  const { projectId } = useParams<{ projectId: string }>();
  const { toast } = useToast();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [employees, setEmployees] = useState<
    Array<{ id: string; firstName: string; lastName: string }>
  >([]);
  const [shifts, setShifts] = useState<
    Array<{ id: string; name: string; startTime: string; endTime: string }>
  >([]);

  const fetchMeta = useCallback(async () => {
    if (!projectId) return;

    setLoadingMeta(true);
    try {
      const [employeesRes, shiftsRes] = await Promise.all([
        employeesApi.list(projectId, 1, 100),
        timeSheetApi.listShifts(projectId),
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
  }, [projectId, toast]);

  useEffect(() => {
    void fetchMeta();
  }, [fetchMeta]);

  const handleRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Duty Roster Management
        </h1>
        <p className="text-muted-foreground mt-2">
          Manage shift schedules, roster rules, and shift swaps.
        </p>
      </div>

      <Tabs defaultValue="calendar" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="calendar">
            <Calendar className="mr-2 h-4 w-4" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="create">
            <Users className="mr-2 h-4 w-4" />
            Create
          </TabsTrigger>
          <TabsTrigger value="bulk">
            <Repeat className="mr-2 h-4 w-4" />
            Bulk
          </TabsTrigger>
          <TabsTrigger value="rules">
            <Shield className="mr-2 h-4 w-4" />
            Rules
          </TabsTrigger>
          <TabsTrigger value="swaps">
            <UserCheck className="mr-2 h-4 w-4" />
            Swaps
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar">
          <Card>
            <CardHeader>
              <CardTitle>Calendar</CardTitle>
            </CardHeader>
            <CardContent>
              {projectId && (
                <RosterCalendar projectId={projectId} key={refreshTrigger} />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="create">
          <Card>
            <CardHeader>
              <CardTitle>Create Roster</CardTitle>
            </CardHeader>
            <CardContent>
              {projectId && (
                loadingMeta ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading employees and shifts...
                  </div>
                ) : (
                  <CreateRosterForm
                    projectId={projectId}
                    employees={employees}
                    shifts={shifts}
                    onSuccess={handleRefresh}
                  />
                )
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
              {projectId && (
                loadingMeta ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading employees and shifts...
                  </div>
                ) : (
                  <BulkCreateRosterForm
                    projectId={projectId}
                    employees={employees}
                    shifts={shifts}
                    onSuccess={handleRefresh}
                  />
                )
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
              {projectId && <RosterRulesManager projectId={projectId} />}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="swaps">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Available Shifts</CardTitle>
              </CardHeader>
              <CardContent>
                {projectId && <AvailableShifts onAccept={handleRefresh} />}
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
