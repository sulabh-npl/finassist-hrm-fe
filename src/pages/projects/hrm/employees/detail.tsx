import { useEffect, useState } from "react";
import { useParams, useNavigate } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { employeesApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Calendar, FileText, AlertCircle, Star } from "lucide-react";
import { formatDate } from "@/utils/date";
import { EmployeeAccessCard } from "./access-card";

interface EmployeeDetail {
    id: string;
    name?: string;
    jobTitle: string;
    wage: number;
    wageType: "HOURLY" | "DAILY" | "MONTHLY";
    skills: string[];
    department?: {
        id: string;
        name: string;
    };
    userId?: string;
}

interface AttendanceRecord {
    id: string;
    date: string;
    status: "PRESENT" | "ABSENT" | "HALF_DAY" | "LEAVE";
    checkInTime?: string;
    checkOutTime?: string;
    notes?: string;
}

interface TaskRecord {
    id: string;
    title: string;
    description?: string;
    status: "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
    dueDate?: string;
    priority: "LOW" | "MEDIUM" | "HIGH";
    assignedAt: string;
}

interface LeaveRecord {
    id: string;
    type: string;
    startDate: string;
    endDate: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    reason?: string;
    approvedBy?: string;
    approvedAt?: string;
}

interface PointsAward {
    id: string;
    points: number;
    reason?: string;
    source: "MANUAL_AWARD" | "TASK_COMPLETION";
    sourceTitle: string;
    awardedBy: string;
    awardedByName: string;
    awardedAt: string;
}

export default function EmployeeDetailPage() {
    const { orgId, id: employeeId } = useParams<{ orgId: string; id: string }>();
    const navigate = useNavigate();
    const { toast } = useToast();

    // Loading states
    const [loadingEmployee, setLoadingEmployee] = useState(true);
    const [loadingAttendance, setLoadingAttendance] = useState(true);
    const [loadingTasks, setLoadingTasks] = useState(true);
    const [loadingLeave, setLoadingLeave] = useState(true);
    const [loadingPoints, setLoadingPoints] = useState(true);
    const [submittingPoints, setSubmittingPoints] = useState(false);

    // Data states
    const [employee, setEmployee] = useState<EmployeeDetail | null>(null);
    const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
    const [tasks, setTasks] = useState<TaskRecord[]>([]);
    const [leave, setLeave] = useState<LeaveRecord[]>([]);
    const [points, setPoints] = useState<PointsAward[]>([]);
    const [totalPoints, setTotalPoints] = useState(0);

    // Modal states
    const [showAwardPointsModal, setShowAwardPointsModal] = useState(false);
    const [awardPointsForm, setAwardPointsForm] = useState({
        points: "",
        reason: "",
    });

    // Pagination states
    interface PaginationMeta {
        page: number;
        limit: number;
        total: number;
        pages: number;
    }
    const [attendancePagination, setAttendancePagination] = useState<PaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        pages: 0,
    });
    const [tasksPagination, setTasksPagination] = useState<PaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        pages: 0,
    });

    const [leavePagination, setLeavePagination] = useState<PaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        pages: 0,
    });
    const [pointsPagination, setPointsPagination] = useState<PaginationMeta>({
        page: 1,
        limit: 10,
        total: 0,
        pages: 0,
    });

    // Fetch employee details
    useEffect(() => {
        const fetchEmployeeData = async () => {
            if (!orgId || !employeeId) return;
            try {
                setLoadingEmployee(true);
                const response = await employeesApi.getById(orgId, employeeId);
                if (response.data.success) {
                    setEmployee(response.data.data);
                }
            } catch (error: any) {
                toast({
                    title: "Error",
                    description: "Failed to fetch employee details",
                    variant: "destructive",
                });
                navigate(`/dash/projects/${orgId}/hrm/employees`);
            } finally {
                setLoadingEmployee(false);
            }
        };

        fetchEmployeeData();
    }, [orgId, employeeId, navigate, toast]);

    // Fetch attendance records
    useEffect(() => {
        const fetchAttendance = async () => {
            if (!orgId || !employeeId) return;
            try {
                setLoadingAttendance(true);
                const response = await employeesApi.getAttendance(
                    orgId,
                    employeeId,
                    attendancePagination.page,
                    attendancePagination.limit,
                );
                if (response.data.success) {
                    setAttendance(response.data.data || []);
                    if (response.data.pagination) {
                        setAttendancePagination(response.data.pagination);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch attendance:", error);
            } finally {
                setLoadingAttendance(false);
            }
        };

        fetchAttendance();
    }, [orgId, employeeId, attendancePagination.page]);

    // Fetch tasks
    useEffect(() => {
        const fetchTasks = async () => {
            if (!orgId || !employeeId) return;
            try {
                setLoadingTasks(true);
                const response = await employeesApi.getTasks(
                    orgId,
                    employeeId,
                    tasksPagination.page,
                    tasksPagination.limit,
                );
                if (response.data.success) {
                    setTasks(response.data.data || []);
                    if (response.data.pagination) {
                        setTasksPagination(response.data.pagination);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch tasks:", error);
            } finally {
                setLoadingTasks(false);
            }
        };

        fetchTasks();
    }, [orgId, employeeId, tasksPagination.page]);

    // Fetch time logs
    // Time Logs removed

    // Fetch leave records
    useEffect(() => {
        const fetchLeave = async () => {
            if (!orgId || !employeeId) return;
            try {
                setLoadingLeave(true);
                const response = await employeesApi.getLeaveRecords(
                    orgId,
                    employeeId,
                    leavePagination.page,
                    leavePagination.limit,
                );
                if (response.data.success) {
                    setLeave(response.data.data || []);
                    if (response.data.pagination) {
                        setLeavePagination(response.data.pagination);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch leave records:", error);
            } finally {
                setLoadingLeave(false);
            }
        };

        fetchLeave();
    }, [orgId, employeeId, leavePagination.page]);

    // Fetch points
    useEffect(() => {
        const fetchPoints = async () => {
            if (!orgId || !employeeId) return;
            try {
                setLoadingPoints(true);
                const response = await employeesApi.getPointsHistory(
                    orgId,
                    employeeId,
                    pointsPagination.page,
                    pointsPagination.limit,
                );
                if (response.data.success) {
                    setPoints(response.data.data || []);
                    setTotalPoints(response.data.totalPoints || 0);
                    if (response.data.pagination) {
                        setPointsPagination(response.data.pagination);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch points:", error);
            } finally {
                setLoadingPoints(false);
            }
        };

        fetchPoints();
    }, [orgId, employeeId, pointsPagination.page]);

    // Award points to employee
    const handleAwardPoints = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!orgId || !employeeId || !awardPointsForm.points) return;

        try {
            setSubmittingPoints(true);
            const response = await employeesApi.awardPoints(orgId, employeeId, {
                points: parseInt(awardPointsForm.points),
                reason: awardPointsForm.reason || undefined,
            });

            if (response.data.success) {
                const newAward = response.data.data;

                // Immediately append the new award to the top of the list
                setPoints((prevPoints) => [newAward, ...prevPoints]);

                // Update total points
                setTotalPoints((prevTotal) => prevTotal + parseInt(awardPointsForm.points));

                // Update pagination total
                setPointsPagination((prev) => ({
                    ...prev,
                    total: prev.total + 1,
                    pages: Math.ceil((prev.total + 1) / prev.limit),
                }));

                toast({
                    title: "Success",
                    description: "Points awarded successfully",
                });
                setShowAwardPointsModal(false);
                setAwardPointsForm({ points: "", reason: "" });
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error?.response?.data?.message || "Failed to award points",
                variant: "destructive",
            });
        } finally {
            setSubmittingPoints(false);
        }
    };

    const getStatusBadgeColor = (
        status: string,
    ): "default" | "secondary" | "destructive" | "outline" => {
        if (status === "PRESENT" || status === "APPROVED" || status === "COMPLETED") {
            return "default";
        } else if (status === "ABSENT" || status === "REJECTED" || status === "CANCELLED") {
            return "destructive";
        } else if (status === "HALF_DAY" || status === "IN_PROGRESS") {
            return "secondary";
        }
        return "outline";
    };

    const getPriorityColor = (
        priority: string,
    ): "default" | "secondary" | "destructive" | "outline" => {
        if (priority === "HIGH") return "destructive";
        if (priority === "MEDIUM") return "secondary";
        return "outline";
    };

    if (loadingEmployee) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-12 w-48" />
                <Card>
                    <CardContent className="pt-6">
                        <div className="space-y-4">
                            <Skeleton className="h-6 w-full" />
                            <Skeleton className="h-6 w-full" />
                            <Skeleton className="h-6 w-3/4" />
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!employee) {
        return (
            <div className="space-y-4">
                <Button
                    variant="outline"
                    onClick={() => navigate(`/dash/projects/${orgId}/hrm/employees`)}
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Employees
                </Button>
                <Card>
                    <CardContent className="pt-6 text-center text-muted-foreground">
                        Employee not found
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => navigate(`/dash/projects/${orgId}/hrm/employees`)}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">{employee.name || "Employee"}</h1>
                        <p className="text-muted-foreground">
                            {employee.jobTitle} • {employee.department?.name}
                        </p>
                    </div>
                </div>
            </div>

            {/* Employee Overview Card */}
            <Card>
                <CardHeader>
                    <CardTitle>Employee Information</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-sm font-medium text-muted-foreground">
                                Job Title
                            </label>
                            <p className="text-lg font-semibold">{employee.jobTitle}</p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-muted-foreground">
                                Department
                            </label>
                            <p className="text-lg font-semibold">
                                {employee.department?.name || "-"}
                            </p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-muted-foreground">
                                Wage
                            </label>
                            <p className="text-lg font-semibold">
                                ₹{Number(employee.wage).toFixed(2)} ({employee.wageType})
                            </p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-muted-foreground">
                                Skills
                            </label>
                            <div className="flex flex-wrap gap-2 mt-1">
                                {employee.skills && employee.skills.length > 0 ? (
                                    employee.skills.map((skill, idx) => (
                                        <Badge key={idx} variant="outline">
                                            {skill}
                                        </Badge>
                                    ))
                                ) : (
                                    <span className="text-muted-foreground">No skills added</span>
                                )}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Access & Role administration (admins / HODs) */}
            {orgId && employeeId && (
                <EmployeeAccessCard
                    orgId={orgId}
                    employeeId={employeeId}
                    employeeName={employee.name}
                />
            )}

            {/* Records Tabs */}
            <Tabs defaultValue="attendance" className="w-full">
                <TabsList className="grid w-full grid-cols-5">
                    <TabsTrigger value="attendance" className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span className="hidden sm:inline">Attendance</span>
                    </TabsTrigger>
                    <TabsTrigger value="tasks" className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        <span className="hidden sm:inline">Tasks</span>
                    </TabsTrigger>
                    {/* Time Logs tab removed per request */}
                    <TabsTrigger value="leave" className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4" />
                        <span className="hidden sm:inline">Leave</span>
                    </TabsTrigger>
                    <TabsTrigger value="points" className="flex items-center gap-2">
                        <Star className="h-4 w-4" />
                        <span className="hidden sm:inline">Points</span>
                    </TabsTrigger>
                </TabsList>

                {/* Attendance Tab */}
                <TabsContent value="attendance">
                    <Card>
                        <CardHeader>
                            <CardTitle>Attendance Records</CardTitle>
                            <CardDescription>
                                Page {attendancePagination.page} of {attendancePagination.pages} (
                                {attendancePagination.total} total)
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loadingAttendance ? (
                                <div className="space-y-3">
                                    {Array.from({ length: 5 }).map((_, idx) => (
                                        <Skeleton key={idx} className="h-10" />
                                    ))}
                                </div>
                            ) : attendance.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    No attendance records found
                                </div>
                            ) : (
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Check In</TableHead>
                                                <TableHead>Check Out</TableHead>
                                                <TableHead>Notes</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {attendance.map((record) => (
                                                <TableRow key={record.id}>
                                                    <TableCell>{formatDate(record.date)}</TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant={getStatusBadgeColor(
                                                                record.status,
                                                            )}
                                                        >
                                                            {record.status}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        {record.checkInTime || "-"}
                                                    </TableCell>
                                                    <TableCell>
                                                        {record.checkOutTime || "-"}
                                                    </TableCell>
                                                    <TableCell className="text-sm text-muted-foreground">
                                                        {record.notes || "-"}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                            {attendancePagination.pages > 1 && (
                                <div className="flex items-center justify-between mt-4">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setAttendancePagination((p) => ({
                                                ...p,
                                                page: Math.max(1, p.page - 1),
                                            }))
                                        }
                                        disabled={attendancePagination.page === 1}
                                    >
                                        Previous
                                    </Button>
                                    <span className="text-sm text-muted-foreground">
                                        Page {attendancePagination.page} of{" "}
                                        {attendancePagination.pages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setAttendancePagination((p) => ({
                                                ...p,
                                                page: Math.min(p.pages, p.page + 1),
                                            }))
                                        }
                                        disabled={
                                            attendancePagination.page === attendancePagination.pages
                                        }
                                    >
                                        Next
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tasks Tab */}
                <TabsContent value="tasks">
                    <Card>
                        <CardHeader>
                            <CardTitle>Assigned Tasks</CardTitle>
                            <CardDescription>
                                Page {tasksPagination.page} of {tasksPagination.pages} (
                                {tasksPagination.total} total)
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loadingTasks ? (
                                <div className="space-y-3">
                                    {Array.from({ length: 5 }).map((_, idx) => (
                                        <Skeleton key={idx} className="h-10" />
                                    ))}
                                </div>
                            ) : tasks.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    No tasks assigned
                                </div>
                            ) : (
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Title</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Priority</TableHead>
                                                <TableHead>Due Date</TableHead>
                                                <TableHead>Assigned</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {tasks.map((task) => (
                                                <TableRow key={task.id}>
                                                    <TableCell className="font-medium">
                                                        {task.title}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant={getStatusBadgeColor(
                                                                task.status,
                                                            )}
                                                        >
                                                            {task.status}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant={getPriorityColor(
                                                                task.priority,
                                                            )}
                                                        >
                                                            {task.priority}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        {task.dueDate
                                                            ? formatDate(task.dueDate)
                                                            : "-"}
                                                    </TableCell>
                                                    <TableCell>
                                                        {formatDate(task.assignedAt)}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                            {tasksPagination.pages > 1 && (
                                <div className="flex items-center justify-between mt-4">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setTasksPagination((p) => ({
                                                ...p,
                                                page: Math.max(1, p.page - 1),
                                            }))
                                        }
                                        disabled={tasksPagination.page === 1}
                                    >
                                        Previous
                                    </Button>
                                    <span className="text-sm text-muted-foreground">
                                        Page {tasksPagination.page} of {tasksPagination.pages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setTasksPagination((p) => ({
                                                ...p,
                                                page: Math.min(p.pages, p.page + 1),
                                            }))
                                        }
                                        disabled={tasksPagination.page === tasksPagination.pages}
                                    >
                                        Next
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Time Logs removed */}

                {/* Leave Tab */}
                <TabsContent value="leave">
                    <Card>
                        <CardHeader>
                            <CardTitle>Leave Records</CardTitle>
                            <CardDescription>
                                Page {leavePagination.page} of {leavePagination.pages} (
                                {leavePagination.total} total)
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loadingLeave ? (
                                <div className="space-y-3">
                                    {Array.from({ length: 5 }).map((_, idx) => (
                                        <Skeleton key={idx} className="h-10" />
                                    ))}
                                </div>
                            ) : leave.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    No leave records found
                                </div>
                            ) : (
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Type</TableHead>
                                                <TableHead>Start Date</TableHead>
                                                <TableHead>End Date</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Reason</TableHead>
                                                <TableHead>Approved By</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {leave.map((record) => (
                                                <TableRow key={record.id}>
                                                    <TableCell className="font-medium">
                                                        {record.type}
                                                    </TableCell>
                                                    <TableCell>
                                                        {formatDate(record.startDate)}
                                                    </TableCell>
                                                    <TableCell>
                                                        {formatDate(record.endDate)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant={getStatusBadgeColor(
                                                                record.status,
                                                            )}
                                                        >
                                                            {record.status}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-sm text-muted-foreground">
                                                        {record.reason || "-"}
                                                    </TableCell>
                                                    <TableCell>
                                                        {record.approvedBy || "-"}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                            {leavePagination.pages > 1 && (
                                <div className="flex items-center justify-between mt-4">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setLeavePagination((p) => ({
                                                ...p,
                                                page: Math.max(1, p.page - 1),
                                            }))
                                        }
                                        disabled={leavePagination.page === 1}
                                    >
                                        Previous
                                    </Button>
                                    <span className="text-sm text-muted-foreground">
                                        Page {leavePagination.page} of {leavePagination.pages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setLeavePagination((p) => ({
                                                ...p,
                                                page: Math.min(p.pages, p.page + 1),
                                            }))
                                        }
                                        disabled={leavePagination.page === leavePagination.pages}
                                    >
                                        Next
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Points Tab */}
                <TabsContent value="points">
                    <Card>
                        <CardHeader className="space-y-4">
                            <div className="flex flex-row items-start justify-between">
                                <div>
                                    <h2 className="text-2xl font-bold">{employee?.name}</h2>
                                    <p className="text-sm text-muted-foreground">
                                        {employee?.jobTitle} • {employee?.department?.name}
                                    </p>
                                </div>
                                <Dialog
                                    open={showAwardPointsModal}
                                    onOpenChange={setShowAwardPointsModal}
                                >
                                    <DialogTrigger asChild>
                                        <Button>
                                            <Star className="h-4 w-4 mr-2" />
                                            Award Points
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                                        <DialogHeader>
                                            <DialogTitle>
                                                Reward / Punish {employee?.name}
                                            </DialogTitle>
                                            <DialogDescription>
                                                Enter positive points for reward or negative points
                                                for punish. 0 is not allowed.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <form onSubmit={handleAwardPoints} className="space-y-4">
                                            <div>
                                                <label className="text-sm font-medium">
                                                    Points
                                                </label>
                                                <Input
                                                    type="number"
                                                    value={awardPointsForm.points}
                                                    onChange={(e) =>
                                                        setAwardPointsForm((prev) => ({
                                                            ...prev,
                                                            points: e.target.value,
                                                        }))
                                                    }
                                                    placeholder="e.g. 10 or -5"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium">
                                                    Reason (Optional)
                                                </label>
                                                <Textarea
                                                    value={awardPointsForm.reason}
                                                    onChange={(e) =>
                                                        setAwardPointsForm((prev) => ({
                                                            ...prev,
                                                            reason: e.target.value,
                                                        }))
                                                    }
                                                    placeholder="Why are you awarding these points?"
                                                />
                                            </div>
                                            <div className="flex gap-2 justify-end">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => setShowAwardPointsModal(false)}
                                                >
                                                    Cancel
                                                </Button>
                                                <Button type="submit" disabled={submittingPoints}>
                                                    {submittingPoints
                                                        ? "Awarding..."
                                                        : "Award Points"}
                                                </Button>
                                            </div>
                                        </form>
                                    </DialogContent>
                                </Dialog>
                            </div>
                            <div className="bg-muted rounded-lg p-4">
                                <p className="text-sm text-muted-foreground">Total Points</p>
                                <p className="text-4xl font-bold">{totalPoints}</p>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {loadingPoints ? (
                                <div className="space-y-3">
                                    {Array.from({ length: 5 }).map((_, idx) => (
                                        <Skeleton key={idx} className="h-10" />
                                    ))}
                                </div>
                            ) : points.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    No points awarded yet
                                </div>
                            ) : (
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Points</TableHead>
                                                <TableHead>Source</TableHead>
                                                <TableHead>Reason / Task</TableHead>
                                                <TableHead>Awarded By</TableHead>
                                                <TableHead>Date</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {points.map((award) => (
                                                <TableRow key={award.id}>
                                                    <TableCell className="font-semibold">
                                                        <Badge
                                                            variant={
                                                                award.points < 0
                                                                    ? "destructive"
                                                                    : "default"
                                                            }
                                                        >
                                                            {award.points}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant={
                                                                award.source === "MANUAL_AWARD"
                                                                    ? "secondary"
                                                                    : "outline"
                                                            }
                                                        >
                                                            {award.source === "MANUAL_AWARD"
                                                                ? "Manual Award"
                                                                : "Task"}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-sm">
                                                        {award.reason || award.sourceTitle || "-"}
                                                    </TableCell>
                                                    <TableCell>{award.awardedByName}</TableCell>
                                                    <TableCell>
                                                        {formatDate(award.awardedAt)}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                            {pointsPagination.pages > 1 && (
                                <div className="flex items-center justify-between mt-4">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setPointsPagination((p) => ({
                                                ...p,
                                                page: Math.max(1, p.page - 1),
                                            }))
                                        }
                                        disabled={pointsPagination.page === 1}
                                    >
                                        Previous
                                    </Button>
                                    <span className="text-sm text-muted-foreground">
                                        Page {pointsPagination.page} of {pointsPagination.pages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setPointsPagination((p) => ({
                                                ...p,
                                                page: Math.min(p.pages, p.page + 1),
                                            }))
                                        }
                                        disabled={pointsPagination.page === pointsPagination.pages}
                                    >
                                        Next
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
