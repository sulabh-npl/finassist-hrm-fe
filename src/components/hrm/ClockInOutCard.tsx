import { useEffect, useState } from "react";
import { attendanceApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Clock, Loader2 } from "lucide-react";
import { useNavigate } from "react-router";
import { useProject } from "@/providers/project-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { getMyKitchenDashboard } from "@/pages/projects/kitchen/kitchens/api";
import { getReportsByKitchen } from "@/pages/projects/kitchen/reports/api";

interface ClockStatus {
    clockedIn: boolean;
    clockInTime?: string;
}

// Shared by the HRM dashboard and the main project dashboard - every staff
// member on an HRM-enabled project should see this, regardless of role.
export function ClockInOutCard({ projectId }: { projectId: string }) {
    const { toast } = useToast();
    const navigate = useNavigate();
    const { project } = useProject();
    const { me } = useHrmAccess();
    const [clockStatus, setClockStatus] = useState<ClockStatus>({ clockedIn: false });
    const [clockingIn, setClockingIn] = useState(false);
    const [eodBlock, setEodBlock] = useState<{ kitchenId: string } | null>(null);

    const loadClockStatus = async () => {
        try {
            const response = await attendanceApi.getMyRecords(projectId);
            const rows = response.data?.data || [];

            const today = new Date();
            today.setUTCHours(0, 0, 0, 0);

            const todayRecord = rows.find((record: any) => {
                const recordDate = new Date(record.date);
                recordDate.setUTCHours(0, 0, 0, 0);
                return recordDate.getTime() === today.getTime();
            });

            if (todayRecord?.clockIn && !todayRecord?.clockOut) {
                setClockStatus({
                    clockedIn: true,
                    clockInTime: new Date(todayRecord.clockIn).toLocaleTimeString(),
                });
            } else {
                setClockStatus({ clockedIn: false });
            }
        } catch (error) {
            setClockStatus({ clockedIn: false });
        }
    };

    useEffect(() => {
        if (!projectId) return;
        loadClockStatus();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projectId]);

    const handleClockIn = async () => {
        try {
            setClockingIn(true);
            const response = await attendanceApi.clockIn(projectId, {});

            setClockStatus({
                clockedIn: true,
                clockInTime: new Date().toLocaleTimeString(),
            });

            toast({
                title: "Success",
                description: response.data?.message || "Clocked in successfully",
            });
        } catch (error: any) {
            toast({
                title: "Error",
                description: error?.response?.data?.message || "Failed to clock in",
                variant: "destructive",
            });
        } finally {
            setClockingIn(false);
        }
    };

    const handleClockOut = async () => {
        setEodBlock(null);

        // A kitchen supervisor must submit today's usage report before
        // clocking out - it's the source of truth for the day's stock
        // deduction, and it's easy to forget once the shift is winding down.
        if (project?.isKitchenEnabled && me?.employeeId) {
            try {
                const dash = await getMyKitchenDashboard(projectId, me.employeeId);
                const kitchenId: string | undefined = dash?.supervising_kitchens?.[0]?.id;
                if (kitchenId) {
                    const todayISO = new Date().toISOString().split("T")[0];
                    const reports = await getReportsByKitchen(kitchenId);
                    const submittedToday = (reports || []).some((r: any) => r.date === todayISO);
                    if (!submittedToday) {
                        setEodBlock({ kitchenId });
                        return;
                    }
                }
            } catch {
                // If the kitchen-side check itself fails, don't block clock-out
                // over it - attendance shouldn't be held hostage by an
                // unrelated service being unreachable.
            }
        }

        try {
            setClockingIn(true);
            const response = await attendanceApi.clockOut(projectId, {});

            const attendance = response.data?.data;
            const isStillClockedIn = Boolean(attendance?.clockIn) && !attendance?.clockOut;

            setClockStatus(
                isStillClockedIn
                    ? {
                          clockedIn: true,
                          clockInTime: new Date(attendance.clockIn).toLocaleTimeString(),
                      }
                    : { clockedIn: false },
            );

            toast({
                title: "Success",
                description: response.data?.message || "Clocked out successfully",
            });
        } catch (error: any) {
            toast({
                title: "Error",
                description: error?.response?.data?.message || "Failed to clock out",
                variant: "destructive",
            });
        } finally {
            setClockingIn(false);
        }
    };

    return (
        <Card className="p-6 border-l-4 border-l-blue-500">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Clock className="w-8 h-8 text-blue-500" />
                    <div>
                        <h2 className="text-lg font-semibold">Time Tracking</h2>
                        <p className="text-sm text-gray-600">
                            {clockStatus.clockedIn
                                ? `Clocked in at ${clockStatus.clockInTime}`
                                : "Not clocked in"}
                        </p>
                    </div>
                </div>
                <Button
                    onClick={clockStatus.clockedIn ? handleClockOut : handleClockIn}
                    disabled={clockingIn}
                    variant={clockStatus.clockedIn ? "destructive" : "default"}
                    size="lg"
                >
                    {clockingIn ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    {clockStatus.clockedIn ? "Clock Out" : "Clock In"}
                </Button>
            </div>
            {eodBlock && (
                <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 flex items-center justify-between gap-3">
                    <p className="text-sm text-amber-800">
                        Submit today's kitchen usage report before clocking out.
                    </p>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                            navigate(`/dash/projects/${projectId}/kitchen/kitchens/detail/${eodBlock.kitchenId}`)
                        }
                    >
                        Go to report
                    </Button>
                </div>
            )}
        </Card>
    );
}
