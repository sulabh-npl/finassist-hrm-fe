import { useEffect, useState } from "react";
import { useParams, useNavigate } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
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
import { employeesApi, departmentsApi, timeSheetApi } from "@/utils/hrmApi";
import { api } from "@/utils/api";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { Loader2, Check, Search, Trash2, Edit2, MailPlus } from "lucide-react";
import { CreateDepartmentDialog } from "@/components/modules/create-department-dialog";
import { CreateShiftDialog } from "@/components/modules/create-shift-dialog";

import type { ProjectRole } from "@/types/project";
import { EmployeeAccessCard } from "./access-card";
import { RoleSelect } from "@/components/hrm/RoleSelect";
import { getProjectRoles } from "@/components/hrm/ProjectRoles";

interface Employee {
    id: string;
    name?: string;
    email?: string;
    jobTitle: string;
    wage: number;
    wageType: "HOURLY" | "DAILY" | "MONTHLY";
    skills: string[];
    status?: "ACTIVE" | "INVITED";
    department?: {
        id: string;
        name: string;
    };
    shift?: {
        id: string;
        name: string;
        isActive: boolean;
    };
    userId?: string;
    roleId?: string | null;
    reportingManagerUserId?: string | null;
}

interface Department {
    id: string;
    name: string;
}

interface ManagerOption {
    id: string;
    userId: string;
    name: string;
    jobTitle?: string;
}

interface Shift {
    id: string;
    name: string;
    isActive: boolean;
}

interface OrgUser {
    userId: string;
    user: {
        name: string;
        email: string;
    };
    accessLevel: string;
}

export default function AllEmployeesPage() {
    const { orgId } = useParams<{ orgId: string }>();
    const navigate = useNavigate();
    const { can, status: hrmStatus } = useHrmAccess();
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [limit] = useState(10);
    const { toast } = useToast();

    // Admins, HODs, and anyone granted MANAGE_EMPLOYEES can manage employees.
    const canManageEmployees = can("MANAGE_EMPLOYEES");

    // Search and filter state
    const [searchQuery, setSearchQuery] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState<string>("");

    // Redirect users without employee-management access (once /me has loaded).
    useEffect(() => {
        if (hrmStatus === "ready" && !canManageEmployees) {
            navigate(`/dash/projects/${orgId}/hrm/departments`);
            toast({
                title: "Access Denied",
                description: "You don't have permission to view employees.",
                variant: "destructive",
            });
        }
    }, [canManageEmployees, hrmStatus, orgId, navigate, toast]);

    // Modal states
    const [showModal, setShowModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteEmployeeId, setDeleteEmployeeId] = useState<string | null>(null);
    const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [shifts, setShifts] = useState<Shift[]>([]);
    const [managerOptions, setManagerOptions] = useState<ManagerOption[]>([]);
    const [orgUsers, setOrgUsers] = useState<OrgUser[]>([]);
    const [filteredUsers, setFilteredUsers] = useState<OrgUser[]>([]);
    const [roles, setRoles] = useState<ProjectRole[]>([]);
    const [rolesLoading, setRolesLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [userSearchOpen, setUserSearchOpen] = useState(false);
    const [inviteMode, setInviteMode] = useState(false);
    const [formData, setFormData] = useState({
        userId: "",
        userName: "",
        email: "",
        roleId: null as string | null,
        jobTitle: "",
        departmentId: "",
        shiftId: "",
        wage: 0,
        wageType: "HOURLY" as "HOURLY" | "DAILY" | "MONTHLY",
        skills: [] as string[],
        reportingManagerUserId: "",
    });
    const [skillInput, setSkillInput] = useState("");

    useEffect(() => {
        fetchEmployees();
    }, [page, searchQuery, departmentFilter]);

    useEffect(() => {
        fetchDepartments();
    }, [orgId]);

    useEffect(() => {
        fetchShifts();
    }, [orgId]);

    useEffect(() => {
        fetchManagers();
    }, [orgId]);

    const fetchEmployees = async () => {
        try {
            setLoading(true);
            const filters: any = {};
            if (searchQuery) filters.search = searchQuery;
            if (departmentFilter) filters.departmentId = departmentFilter;

            const response = await employeesApi.list(orgId!, page, limit, filters);
            if (response.data.success) {
                setEmployees(response.data.data);
                setTotal(response.data.pagination.total);
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description:
                    error.response?.data?.message || "Failed to fetch employees",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const fetchDepartments = async () => {
        try {
            const response = await departmentsApi.list(orgId!, 1, 100);
            if (response.data.success) {
                setDepartments(response.data.data);
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to fetch departments",
                variant: "destructive",
            });
        }
    };

    const fetchShifts = async () => {
        try {
            const response = await timeSheetApi.listShifts(orgId!);
            setShifts(response.data.data || []);
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to fetch shifts",
                variant: "destructive",
            });
        }
    };

    const fetchManagers = async () => {
        if (!orgId) return;
        try {
            const response = await employeesApi.list(orgId, 1, 200);
            if (response.data.success) {
                setManagerOptions(
                    (response.data.data || [])
                        .filter((e: any) => e.status !== "INVITED" && e.userId)
                        .map((e: any) => ({
                            id: e.id,
                            userId: e.userId,
                            name: e.name,
                            jobTitle: e.jobTitle,
                        })),
                );
            }
        } catch {
            // The form still works without a manager list.
        }
    };

    const fetchOrgUsers = async () => {
        try {
            const response = await api.get(`/orgs/${orgId}/users`);
            if (response.data.access) {
                setOrgUsers(response.data.access);
                setFilteredUsers(response.data.access);
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to fetch organization users",
                variant: "destructive",
            });
        }
    };

    const fetchRoles = async () => {
        if (!orgId) return;
        try {
            setRolesLoading(true);
            const response = await getProjectRoles(orgId, { page: 1, limit: 100 });
            setRoles(response?.data || []);
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to fetch project roles",
                variant: "destructive",
            });
        } finally {
            setRolesLoading(false);
        }
    };

    const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

    const handleOpenModal = () => {
        setFormData({
            userId: "",
            userName: "",
            email: "",
            roleId: null,
            jobTitle: "",
            departmentId: "",
            shiftId: "",
            wage: 0,
            wageType: "HOURLY",
            skills: [],
            reportingManagerUserId: "",
        });
        setSkillInput("");
        setUserSearchOpen(false);
        setInviteMode(false);
        fetchDepartments();
        fetchOrgUsers();
        fetchRoles();
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setFormData({
            userId: "",
            userName: "",
            email: "",
            roleId: null,
            jobTitle: "",
            departmentId: "",
            shiftId: "",
            wage: 0,
            wageType: "HOURLY",
            skills: [],
            reportingManagerUserId: "",
        });
        setSkillInput("");
        setUserSearchOpen(false);
        setInviteMode(false);
    };

    const handleUserSearch = (searchTerm: string) => {
        setFormData({ ...formData, userName: searchTerm, userId: "", email: "" });
        setInviteMode(false);

        if (searchTerm.trim()) {
            const filtered = orgUsers.filter(
                (user) =>
                    user.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    user.user.email.toLowerCase().includes(searchTerm.toLowerCase()),
            );
            setFilteredUsers(filtered);
            setUserSearchOpen(true);

            if (filtered.length === 0 && isValidEmail(searchTerm.trim())) {
                setInviteMode(true);
                setFormData((prev) => ({
                    ...prev,
                    email: searchTerm.trim().toLowerCase(),
                    userName: searchTerm.trim(),
                }));
            }
        } else {
            setFilteredUsers(orgUsers);
            setUserSearchOpen(false);
            setInviteMode(false);
        }
    };

    const handleSelectUser = (user: OrgUser) => {
        setFormData({
            ...formData,
            userId: user.userId,
            userName: user.user.name,
            email: "",
            roleId: null,
        });
        setInviteMode(false);
        setUserSearchOpen(false);
    };

    const handleSelectInvite = () => {
        if (!isValidEmail(formData.userName.trim())) return;
        setFormData((prev) => ({
            ...prev,
            userId: "",
            email: prev.userName.trim().toLowerCase(),
        }));
        setInviteMode(true);
        setUserSearchOpen(false);
    };

    const addSkill = () => {
        if (skillInput.trim() && !formData.skills.includes(skillInput.trim())) {
            setFormData({
                ...formData,
                skills: [...formData.skills, skillInput.trim()],
            });
            setSkillInput("");
        }
    };

    const removeSkill = (skill: string) => {
        setFormData({
            ...formData,
            skills: formData.skills.filter((s) => s !== skill),
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!inviteMode && !formData.userId) {
            toast({
                title: "Validation Error",
                description: "Please select an existing user or enter an email to invite",
                variant: "destructive",
            });
            return;
        }

        if (inviteMode && !formData.email) {
            toast({
                title: "Validation Error",
                description: "Please enter a valid email address to invite",
                variant: "destructive",
            });
            return;
        }

        // Check for duplicate employee (only for existing users)
        if (!inviteMode && employees.some((emp) => emp.userId === formData.userId && emp.status !== "INVITED")) {
            toast({
                title: "Duplicate Employee",
                description: "This employee has already been added.",
                variant: "destructive",
            });
            return;
        }

        if (!formData.jobTitle.trim() || !formData.departmentId) {
            toast({
                title: "Validation Error",
                description: "Please fill in all required fields",
                variant: "destructive",
            });
            return;
        }

        try {
            setSubmitting(true);
            const wageNum =
                typeof formData.wage === "string"
                    ? parseFloat(formData.wage)
                    : formData.wage;
            if (isNaN(wageNum) || wageNum <= 0) {
                toast({
                    title: "Validation Error",
                    description: "Wage must be a valid number greater than 0",
                    variant: "destructive",
                });
                setSubmitting(false);
                return;
            }

            const payload: Record<string, unknown> = {
                name: formData.userName,
                jobTitle: formData.jobTitle,
                departmentId: formData.departmentId,
                shiftId: formData.shiftId || undefined,
                wage: wageNum,
                wageType: formData.wageType,
                skills: formData.skills,
                reportingManagerUserId: formData.reportingManagerUserId || null,
            };

            if (inviteMode) {
                payload.email = formData.email;
                if (formData.roleId) {
                    payload.roleId = formData.roleId;
                }
            } else {
                payload.userId = formData.userId;
            }

            const response = await employeesApi.create(orgId!, payload);
            toast({
                title: "Success",
                description: response.data.invited
                    ? "Invitation sent. Employee will be added when they accept."
                    : "Employee created successfully",
            });
            handleCloseModal();
            fetchEmployees();
        } catch (error: any) {
            toast({
                title: "Error",
                description:
                    error.response?.data?.message || "Failed to create employee",
                variant: "destructive",
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = (id: string) => {
        setDeleteEmployeeId(id);
        setShowDeleteConfirm(true);
    };

    const actuallyDeleteEmployee = async () => {
        if (!deleteEmployeeId) return;

        try {
            await employeesApi.delete(orgId!, deleteEmployeeId);
            toast({
                title: "Success",
                description: "Employee deleted successfully",
            });
            setShowDeleteConfirm(false);
            setDeleteEmployeeId(null);
            fetchEmployees();
        } catch (error: any) {
            toast({
                title: "Error",
                description:
                    error.response?.data?.message || "Failed to delete employee",
                variant: "destructive",
            });
        }
    };

    const handleOpenEditModal = (emp: Employee) => {
        setEditingEmployee(emp);
        setFormData({
            userId: emp.userId || "",
            userName: emp.name || "",
            email: emp.email || "",
            roleId: null,
            jobTitle: emp.jobTitle,
            departmentId: emp.department?.id || "",
            shiftId: emp.shift?.id || "",
            wage: emp.wage,
            wageType: emp.wageType,
            skills: emp.skills || [],
            reportingManagerUserId: emp.reportingManagerUserId || "",
        });
        setUserSearchOpen(false);
        setShowEditModal(true);
    };

    const handleCloseEditModal = () => {
        setShowEditModal(false);
        setEditingEmployee(null);
        setFormData({
            userId: "",
            userName: "",
            email: "",
            roleId: null,
            jobTitle: "",
            departmentId: "",
            shiftId: "",
            wage: 0,
            wageType: "HOURLY",
            skills: [],
            reportingManagerUserId: "",
        });
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.jobTitle.trim() || !formData.departmentId) {
            toast({
                title: "Validation Error",
                description: "Please fill in all required fields",
                variant: "destructive",
            });
            return;
        }

        if (!editingEmployee) return;

        try {
            setSubmitting(true);
            const wageNum =
                typeof formData.wage === "string"
                    ? parseFloat(formData.wage)
                    : formData.wage;
            if (isNaN(wageNum) || wageNum <= 0) {
                toast({
                    title: "Validation Error",
                    description: "Wage must be a valid number greater than 0",
                    variant: "destructive",
                });
                setSubmitting(false);
                return;
            }
            await employeesApi.update(orgId!, editingEmployee.id, {
                jobTitle: formData.jobTitle,
                departmentId: formData.departmentId,
                shiftId: formData.shiftId || undefined,
                wage: wageNum,
                wageType: formData.wageType,
                skills: formData.skills,
                reportingManagerUserId: formData.reportingManagerUserId || null,
            });
            toast({
                title: "Success",
                description: "Employee updated successfully",
            });
            handleCloseEditModal();
            fetchEmployees();
        } catch (error: any) {
            toast({
                title: "Error",
                description:
                    error.response?.data?.message ||
                    error.response?.data?.details?.[0]?.message ||
                    "Failed to update employee",
                variant: "destructive",
            });
        } finally {
            setSubmitting(false);
        }
    };

    const totalPages = Math.ceil(total / limit);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Employees</h1>
                    <p className="text-muted-foreground mt-1">Manage your organization's employees</p>
                </div>
                <Button onClick={handleOpenModal}>+ Add Employee</Button>
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>All Employees</CardTitle>
                            <CardDescription>
                                Total: {total} employee{total !== 1 ? "s" : ""}
                            </CardDescription>
                        </div>
                        <div className="flex gap-2">
                            {(searchQuery || departmentFilter) && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setSearchQuery("");
                                        setDepartmentFilter("");
                                        setPage(1);
                                    }}
                                >
                                    Clear Filters
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-col gap-3">
                        {/* Search Bar */}
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by name or job title..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setPage(1);
                                }}
                                className="pl-9"
                            />
                        </div>

                        {/* Department Filter */}
                        <select
                            value={departmentFilter}
                            onChange={(e) => {
                                setDepartmentFilter(e.target.value);
                                setPage(1);
                            }}
                            className="px-3 py-2 border rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-xs"
                        >
                            <option value="">All Departments</option>
                            {departments.map((dept) => (
                                <option key={dept.id} value={dept.id}>
                                    {dept.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {loading ? (
                        <div className="space-y-3">
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Employee</TableHead>
                                            <TableHead>Job Title</TableHead>
                                            <TableHead>Department</TableHead>
                                            <TableHead>Shift</TableHead>
                                            <TableHead>Wage</TableHead>
                                            <TableHead>Wage Type</TableHead>
                                            <TableHead>Skills</TableHead>
                                            <TableHead className="w-[80px]">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {Array.from({ length: 5 }).map((_, idx) => (
                                            <TableRow key={idx}>
                                                <TableCell>
                                                    <Skeleton className="h-4 w-32" />
                                                </TableCell>
                                                <TableCell>
                                                    <Skeleton className="h-4 w-24" />
                                                </TableCell>
                                                <TableCell>
                                                    <Skeleton className="h-4 w-28" />
                                                </TableCell>
                                                <TableCell>
                                                    <Skeleton className="h-4 w-24" />
                                                </TableCell>
                                                <TableCell>
                                                    <Skeleton className="h-4 w-20" />
                                                </TableCell>
                                                <TableCell>
                                                    <Skeleton className="h-6 w-16" />
                                                </TableCell>
                                                <TableCell>
                                                    <Skeleton className="h-6 w-24" />
                                                </TableCell>
                                                <TableCell>
                                                    <Skeleton className="h-8 w-12" />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    ) : employees.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            {searchQuery || departmentFilter
                                ? "No matching employees found"
                                : "No employees yet"}
                        </div>
                    ) : (
                        <>
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Employee</TableHead>
                                            <TableHead>Job Title</TableHead>
                                            <TableHead>Department</TableHead>
                                            <TableHead>Shift</TableHead>
                                            <TableHead>Wage</TableHead>
                                            <TableHead>Wage Type</TableHead>
                                            <TableHead>Skills</TableHead>
                                            <TableHead className="w-[80px]">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {employees.map((emp) => (
                                            <TableRow
                                                key={emp.id}
                                                className={
                                                    emp.status === "INVITED"
                                                        ? "hover:bg-muted/50"
                                                        : "cursor-pointer hover:bg-muted/50"
                                                }
                                                onClick={() => {
                                                    if (emp.status === "INVITED") return;
                                                    navigate(
                                                        `/dash/projects/${orgId}/hrm/employees/${emp.id}`,
                                                    );
                                                }}
                                            >
                                                <TableCell className="font-medium">
                                                    <div className="flex items-center gap-2">
                                                        <span>{emp.name || emp.email || "-"}</span>
                                                        {emp.status === "INVITED" && (
                                                            <Badge variant="secondary" className="text-xs">
                                                                Invited
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell>{emp.jobTitle}</TableCell>
                                                <TableCell>{emp.department?.name || "-"}</TableCell>
                                                <TableCell onClick={(e) => e.stopPropagation()}>
                                                    {emp.shift?.name ? (
                                                        <Badge variant="outline" className="text-xs">
                                                            {emp.shift.name}
                                                        </Badge>
                                                    ) : (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-7 text-xs"
                                                            onClick={() => handleOpenEditModal(emp)}
                                                        >
                                                            Assign Shift
                                                        </Button>
                                                    )}
                                                </TableCell>
                                                <TableCell>₹{Number(emp.wage).toFixed(2)}</TableCell>
                                                <TableCell>
                                                    <Badge
                                                        variant="secondary"
                                                        className="text-xs font-medium"
                                                    >
                                                        {emp.wageType}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-wrap gap-1">
                                                        {emp.skills?.slice(0, 2).map((skill, idx) => (
                                                            <Badge
                                                                key={idx}
                                                                variant="outline"
                                                                className="text-xs"
                                                            >
                                                                {skill}
                                                            </Badge>
                                                        ))}
                                                        {emp.skills?.length > 2 && (
                                                            <Badge
                                                                variant="outline"
                                                                className="text-xs"
                                                            >
                                                                +{emp.skills.length - 2}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell onClick={(e) => e.stopPropagation()}>
                                                    <div className="flex items-center gap-1">
                                                        {emp.status !== "INVITED" && (
                                                            <>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="h-8 w-8"
                                                                    onClick={() => handleOpenEditModal(emp)}
                                                                >
                                                                    <Edit2 className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="h-8 w-8 text-destructive hover:text-destructive"
                                                                    onClick={() => handleDelete(emp.id)}
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Pagination */}
                            <div className="flex items-center justify-center gap-4 pt-4">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={page === 1}
                                    onClick={() => setPage(page - 1)}
                                >
                                    Previous
                                </Button>
                                <span className="text-sm text-muted-foreground">
                                    Page {page} of {totalPages || 1}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage(page + 1)}
                                >
                                    Next
                                </Button>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Add Employee Modal */}
            <Dialog open={showModal} onOpenChange={setShowModal}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Add Employee</DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-3 px-4">
                        {/* User Search */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                User
                            </label>
                            <div className="relative">
                                <Input
                                    type="text"
                                    placeholder="Search by name or email..."
                                    value={formData.userName}
                                    onChange={(e) => handleUserSearch(e.target.value)}
                                    onFocus={() =>
                                        formData.userName.trim() && setUserSearchOpen(true)
                                    }
                                />
                                {userSearchOpen && filteredUsers.length > 0 && (
                                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10 max-h-48 overflow-y-auto">
                                        {filteredUsers.map((user) => (
                                            <button
                                                key={user.userId}
                                                type="button"
                                                onClick={() => handleSelectUser(user)}
                                                className="w-full text-left px-4 py-2 hover:bg-blue-50 flex items-center justify-between group"
                                            >
                                                <div>
                                                    <div className="font-medium text-sm">
                                                        {user.user.name}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        {user.user.email}
                                                    </div>
                                                </div>
                                                {formData.userId === user.userId && (
                                                    <Check size={16} className="text-blue-600" />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {userSearchOpen &&
                                    filteredUsers.length === 0 &&
                                    isValidEmail(formData.userName.trim()) && (
                                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                                            <button
                                                type="button"
                                                onClick={handleSelectInvite}
                                                className="w-full text-left px-4 py-3 hover:bg-blue-50 flex items-center gap-2"
                                            >
                                                <MailPlus size={16} className="text-blue-600" />
                                                <div>
                                                    <div className="font-medium text-sm">
                                                        Invite {formData.userName.trim()}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        User not found — send project invitation
                                                    </div>
                                                </div>
                                            </button>
                                        </div>
                                    )}
                                {formData.userId && !inviteMode && (
                                    <div className="mt-2 text-sm text-green-600 flex items-center gap-1">
                                        <Check size={16} />
                                        Selected: {formData.userName}
                                    </div>
                                )}
                                {inviteMode && formData.email && (
                                    <div className="mt-2 text-sm text-blue-600 flex items-center gap-1">
                                        <MailPlus size={16} />
                                        Will invite: {formData.email}
                                    </div>
                                )}
                            </div>
                        </div>

                        {inviteMode && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Project Role
                                </label>
                                <RoleSelect
                                    value={formData.roleId}
                                    onValueChange={(value) =>
                                        setFormData({ ...formData, roleId: value })
                                    }
                                    roles={roles}
                                    loading={rolesLoading}
                                    placeholder="Select role (optional)"
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                    Role will be assigned when the user accepts the invitation.
                                </p>
                            </div>
                        )}

                        {/* Job Title */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Job Title *
                            </label>
                            <Input
                                placeholder="Job Title"
                                value={formData.jobTitle}
                                onChange={(e) =>
                                    setFormData({ ...formData, jobTitle: e.target.value })
                                }
                                required
                            />
                        </div>

                        {/* Department */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Department *
                            </label>
                            <div className="border rounded-md overflow-hidden">
                                <select
                                    value={formData.departmentId}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            departmentId: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                >
                                    <option value="">Select a department</option>
                                    {departments.map((dept) => (
                                        <option key={dept.id} value={dept.id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </select>
                                <div className="border-t">
                                    <CreateDepartmentDialog
                                        projectId={orgId!}
                                        onSuccess={(dept) => {
                                            setDepartments((prev) => {
                                                if (prev.some((d) => d.id === dept.id)) {
                                                    return prev;
                                                }
                                                return [...prev, dept];
                                            });
                                            setFormData((prev) => ({
                                                ...prev,
                                                departmentId: dept.id,
                                            }));
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Reporting Manager */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Reporting Manager
                            </label>
                            <select
                                value={formData.reportingManagerUserId}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        reportingManagerUserId: e.target.value,
                                    })
                                }
                                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">None (admin / department head)</option>
                                {managerOptions
                                    .filter((m) => m.userId !== formData.userId)
                                    .map((m) => (
                                        <option key={m.userId} value={m.userId}>
                                            {m.name}
                                            {m.jobTitle ? ` — ${m.jobTitle}` : ""}
                                        </option>
                                    ))}
                            </select>
                            <p className="text-xs text-gray-500 mt-1">
                                The manager can view and approve this employee's requests.
                            </p>
                        </div>

                        {/* Shift */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Shift
                            </label>
                            <div className="border rounded-md overflow-hidden">
                                <select
                                    value={formData.shiftId}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            shiftId: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="">No shift assigned</option>
                                    {shifts.map((shift) => (
                                        <option key={shift.id} value={shift.id}>
                                            {shift.name}
                                        </option>
                                    ))}
                                </select>
                                <div className="border-t">
                                    <CreateShiftDialog
                                        projectId={orgId!}
                                        onSuccess={(shift) => {
                                            setShifts((prev) => {
                                                if (prev.some((s) => s.id === shift.id)) {
                                                    return prev;
                                                }
                                                return [...prev, { ...shift, isActive: true }];
                                            });
                                            setFormData((prev) => ({
                                                ...prev,
                                                shiftId: shift.id,
                                            }));
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Wage Type */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Wage Type *
                            </label>
                            <select
                                value={formData.wageType}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        wageType: e.target.value as "HOURLY" | "DAILY" | "MONTHLY",
                                    })
                                }
                                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            >
                                <option value="">Select wage type</option>
                                <option value="HOURLY">Hourly</option>
                                <option value="DAILY">Daily</option>
                                <option value="MONTHLY">Monthly</option>
                            </select>
                        </div>

                        {/* Wage */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Wage (₹)
                            </label>
                            <Input
                                type="text"
                                inputMode="numeric"
                                placeholder="Enter wage amount"
                                value={formData.wage || ""}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setFormData({
                                        ...formData,
                                        wage: val === "" ? 0 : parseFloat(val) || 0,
                                    });
                                }}
                            />
                        </div>

                        {/* Skills */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Skills
                            </label>
                            <div className="flex gap-2 mb-2">
                                <Input
                                    placeholder="Add a skill and press Add"
                                    value={skillInput}
                                    onChange={(e) => setSkillInput(e.target.value)}
                                    onKeyPress={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            addSkill();
                                        }
                                    }}
                                />
                                <Button type="button" onClick={addSkill} variant="outline">
                                    Add
                                </Button>
                            </div>
                            {formData.skills.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {formData.skills.map((skill, idx) => (
                                        <span
                                            key={idx}
                                            className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                                        >
                                            {skill}
                                            <button
                                                type="button"
                                                onClick={() => removeSkill(skill)}
                                                className="hover:text-blue-600"
                                            >
                                                ×
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <DialogFooter className="flex gap-3 pt-6">
                            <Button type="submit" disabled={submitting} className="flex-1">
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        {inviteMode ? "Sending invite..." : "Creating..."}
                                    </>
                                ) : inviteMode ? (
                                    "Invite & Add Employee"
                                ) : (
                                    "Create Employee"
                                )}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleCloseModal}
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Employee Modal */}
            <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit Employee</DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleEditSubmit} className="space-y-3 px-4">
                        {/* Job Title */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Job Title *
                            </label>
                            <Input
                                placeholder="Job Title"
                                value={formData.jobTitle}
                                onChange={(e) =>
                                    setFormData({ ...formData, jobTitle: e.target.value })
                                }
                                required
                            />
                        </div>

                        {/* Department */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Department *
                            </label>
                            <div className="border rounded-md overflow-hidden">
                                <select
                                    value={formData.departmentId}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            departmentId: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                >
                                    <option value="">Select a department</option>
                                    {departments.map((dept) => (
                                        <option key={dept.id} value={dept.id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </select>
                                <div className="border-t">
                                    <CreateDepartmentDialog
                                        projectId={orgId!}
                                        onSuccess={(dept) => {
                                            setDepartments((prev) => {
                                                if (prev.some((d) => d.id === dept.id)) {
                                                    return prev;
                                                }
                                                return [...prev, dept];
                                            });
                                            setFormData((prev) => ({
                                                ...prev,
                                                departmentId: dept.id,
                                            }));
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Reporting Manager */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Reporting Manager
                            </label>
                            <select
                                value={formData.reportingManagerUserId}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        reportingManagerUserId: e.target.value,
                                    })
                                }
                                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">None (admin / department head)</option>
                                {managerOptions
                                    .filter((m) => m.userId !== formData.userId)
                                    .map((m) => (
                                        <option key={m.userId} value={m.userId}>
                                            {m.name}
                                            {m.jobTitle ? ` — ${m.jobTitle}` : ""}
                                        </option>
                                    ))}
                            </select>
                            <p className="text-xs text-gray-500 mt-1">
                                The manager can view and approve this employee's requests.
                            </p>
                        </div>

                        {/* Shift */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Shift
                            </label>
                            <div className="border rounded-md overflow-hidden">
                                <select
                                    value={formData.shiftId}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            shiftId: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="">No shift assigned</option>
                                    {shifts.map((shift) => (
                                        <option key={shift.id} value={shift.id}>
                                            {shift.name}
                                        </option>
                                    ))}
                                </select>
                                <div className="border-t">
                                    <CreateShiftDialog
                                        projectId={orgId!}
                                        onSuccess={(shift) => {
                                            setShifts((prev) => {
                                                if (prev.some((s) => s.id === shift.id)) {
                                                    return prev;
                                                }
                                                return [...prev, { ...shift, isActive: true }];
                                            });
                                            setFormData((prev) => ({
                                                ...prev,
                                                shiftId: shift.id,
                                            }));
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Wage Type */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Wage Type *
                            </label>
                            <select
                                value={formData.wageType}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        wageType: e.target.value as "HOURLY" | "DAILY" | "MONTHLY",
                                    })
                                }
                                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            >
                                <option value="">Select wage type</option>
                                <option value="HOURLY">Hourly</option>
                                <option value="DAILY">Daily</option>
                                <option value="MONTHLY">Monthly</option>
                            </select>
                        </div>

                        {/* Wage */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Wage (₹)
                            </label>
                            <Input
                                type="text"
                                inputMode="numeric"
                                placeholder="Enter wage amount"
                                value={formData.wage || ""}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setFormData({
                                        ...formData,
                                        wage: val === "" ? 0 : parseFloat(val) || 0,
                                    });
                                }}
                            />
                        </div>

                        {/* Skills */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Skills
                            </label>
                            <div className="flex gap-2 mb-2">
                                <Input
                                    placeholder="Add a skill and press Add"
                                    value={skillInput}
                                    onChange={(e) => setSkillInput(e.target.value)}
                                    onKeyPress={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            addSkill();
                                        }
                                    }}
                                />
                                <Button type="button" onClick={addSkill} variant="outline">
                                    Add
                                </Button>
                            </div>
                            {formData.skills.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {formData.skills.map((skill, idx) => (
                                        <span
                                            key={idx}
                                            className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                                        >
                                            {skill}
                                            <button
                                                type="button"
                                                onClick={() => removeSkill(skill)}
                                                className="hover:text-blue-600"
                                            >
                                                ×
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Access & Role administration (admins / HODs) */}
                        {editingEmployee && (
                            <div className="pt-2">
                                <EmployeeAccessCard
                                    orgId={orgId!}
                                    employeeId={editingEmployee.id}
                                    employeeName={editingEmployee.name}
                                />
                            </div>
                        )}

                        {/* Actions */}
                        <DialogFooter className="flex gap-3 pt-6">
                            <Button type="submit" disabled={submitting} className="flex-1">
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Updating...
                                    </>
                                ) : (
                                    "Update Employee"
                                )}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleCloseEditModal}
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Delete Employee</DialogTitle>
                    </DialogHeader>

                    <div className="py-4 px-4">
                        <p className="text-gray-700 mb-6">
                            Are you sure you want to delete this employee? This action cannot be
                            undone.
                        </p>

                        <DialogFooter className="flex gap-3">
                            <Button
                                onClick={actuallyDeleteEmployee}
                                variant="destructive"
                                className="flex-1"
                            >
                                Delete
                            </Button>
                            <Button
                                onClick={() => {
                                    setShowDeleteConfirm(false);
                                    setDeleteEmployeeId(null);
                                }}
                                variant="outline"
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}


