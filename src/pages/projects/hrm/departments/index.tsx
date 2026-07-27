import { useEffect, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { departmentsApi, employeesApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import type { DepartmentHead } from "@/types/hrm";
import { Loader2, Search } from "lucide-react";

interface Department {
    id: string;
    name: string;
    description?: string;
    _count?: {
        employees: number;
        projects: number;
    };
}

interface EmployeeOption {
    id: string;
    userId: string;
    name: string;
    jobTitle?: string;
}

export default function AllDepartmentsPage() {
    const { orgId } = useParams<{ orgId: string }>();
    const { can } = useHrmAccess();
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [limit] = useState(10);
    const { toast } = useToast();

    const canManageDepartments = can("MANAGE_DEPARTMENTS");
    const canManageHeads = can("MANAGE_HRM_ROLES"); // admin only

    // Department-heads management dialog
    const [headsDept, setHeadsDept] = useState<Department | null>(null);
    const [heads, setHeads] = useState<DepartmentHead[]>([]);
    const [headsLoading, setHeadsLoading] = useState(false);
    const [employeeOptions, setEmployeeOptions] = useState<EmployeeOption[]>([]);
    const [selectedHeadUserId, setSelectedHeadUserId] = useState("");
    const [headSubmitting, setHeadSubmitting] = useState(false);

    // Search and filter state
    const [searchQuery, setSearchQuery] = useState("");

    // Modal states
    const [showModal, setShowModal] = useState(false);
    const [editingDept, setEditingDept] = useState<Department | null>(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteDeptId, setDeleteDeptId] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        description: "",
    });

    useEffect(() => {
        fetchDepartments();
    }, [page, searchQuery]);

    const fetchDepartments = async () => {
        try {
            setLoading(true);
            const filters = searchQuery ? { search: searchQuery } : {};
            const response = await departmentsApi.list(orgId!, page, limit, filters);
            if (response.data.success) {
                setDepartments(response.data.data);
                setTotal(response.data.pagination.total);
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to fetch departments",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = () => {
        setFormData({
            name: "",
            description: "",
        });
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setFormData({
            name: "",
            description: "",
        });
    };

    const handleOpenEditModal = (dept: Department) => {
        setEditingDept(dept);
        setFormData({
            name: dept.name,
            description: dept.description || "",
        });
        setShowEditModal(true);
    };

    const handleCloseEditModal = () => {
        setShowEditModal(false);
        setEditingDept(null);
        setFormData({
            name: "",
            description: "",
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            toast({
                title: "Validation Error",
                description: "Please enter a department name",
                variant: "destructive",
            });
            return;
        }

        try {
            setSubmitting(true);
            await departmentsApi.create(orgId!, formData);
            toast({
                title: "Success",
                description: "Department created successfully",
            });
            handleCloseModal();
            setPage(1);
            fetchDepartments();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to create department",
                variant: "destructive",
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            toast({
                title: "Validation Error",
                description: "Please enter a department name",
                variant: "destructive",
            });
            return;
        }

        if (!editingDept) return;

        try {
            setSubmitting(true);
            await departmentsApi.update(orgId!, editingDept.id, formData);
            toast({
                title: "Success",
                description: "Department updated successfully",
            });
            handleCloseEditModal();
            fetchDepartments();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to update department",
                variant: "destructive",
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = (id: string) => {
        setDeleteDeptId(id);
        setShowDeleteConfirm(true);
    };

    const actuallyDeleteDepartment = async () => {
        if (!deleteDeptId) return;

        try {
            await departmentsApi.delete(orgId!, deleteDeptId);
            toast({
                title: "Success",
                description: "Department deleted successfully",
            });
            setShowDeleteConfirm(false);
            setDeleteDeptId(null);
            fetchDepartments();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to delete department",
                variant: "destructive",
            });
        }
    };

    const openHeadsDialog = async (dept: Department) => {
        setHeadsDept(dept);
        setSelectedHeadUserId("");
        setHeadsLoading(true);
        try {
            const [headsRes, empRes] = await Promise.all([
                departmentsApi.listHeads(orgId!, dept.id),
                employeesApi.list(orgId!, 1, 100, { departmentId: dept.id }),
            ]);
            setHeads(headsRes.data.data || []);
            setEmployeeOptions(
                (empRes.data.data || [])
                    .filter((e: any) => e.status !== "INVITED" && e.userId)
                    .map((e: any) => ({
                        id: e.id,
                        userId: e.userId,
                        name: e.name,
                        jobTitle: e.jobTitle,
                    })),
            );
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to load department heads",
                variant: "destructive",
            });
        } finally {
            setHeadsLoading(false);
        }
    };

    const refreshHeads = async () => {
        if (!headsDept) return;
        const res = await departmentsApi.listHeads(orgId!, headsDept.id);
        setHeads(res.data.data || []);
    };

    const handleAddHead = async () => {
        if (!headsDept || !selectedHeadUserId) return;
        try {
            setHeadSubmitting(true);
            await departmentsApi.addHead(orgId!, headsDept.id, selectedHeadUserId);
            toast({ title: "Success", description: "Department head added" });
            setSelectedHeadUserId("");
            await refreshHeads();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to add head",
                variant: "destructive",
            });
        } finally {
            setHeadSubmitting(false);
        }
    };

    const handleRemoveHead = async (userId: string) => {
        if (!headsDept) return;
        try {
            await departmentsApi.removeHead(orgId!, headsDept.id, userId);
            toast({ title: "Success", description: "Department head removed" });
            await refreshHeads();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to remove head",
                variant: "destructive",
            });
        }
    };

    const totalPages = Math.ceil(total / limit);
    const headUserIds = new Set(heads.map((h) => h.userId));

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Departments</h1>
                {canManageDepartments && (
                    <Button onClick={handleOpenModal}>+ Create Department</Button>
                )}
            </div>

            {/* Search Bar */}
            <div className="bg-gray-50 p-4 rounded-lg border">
                <div className="relative">
                    <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <Input
                        type="text"
                        placeholder="Search by department name or description..."
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setPage(1);
                        }}
                        className="pl-10"
                    />
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 animate-spin" />
                </div>
            ) : (
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="px-6 py-3 text-left font-semibold">Name</th>
                                <th className="px-6 py-3 text-left font-semibold">Description</th>
                                <th className="px-6 py-3 text-left font-semibold">Employees</th>
                                <th className="px-6 py-3 text-left font-semibold">Projects</th>
                                <th className="px-6 py-3 text-left font-semibold">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {departments.map((dept) => (
                                <tr key={dept.id} className="border-b hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium">{dept.name}</td>
                                    <td className="px-6 py-4 text-gray-600">
                                        {dept.description || "-"}
                                    </td>
                                    <td className="px-6 py-4">{dept._count?.employees || 0}</td>
                                    <td className="px-6 py-4">{dept._count?.projects || 0}</td>
                                    <td className="px-6 py-4 space-x-2">
                                        {canManageHeads && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => openHeadsDialog(dept)}
                                            >
                                                Heads
                                            </Button>
                                        )}
                                        {canManageDepartments && (
                                            <>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleOpenEditModal(dept)}
                                                >
                                                    Edit
                                                </Button>
                                                <Button
                                                    variant="destructive"
                                                    size="sm"
                                                    className="hidden"
                                                    onClick={() => handleDelete(dept.id)}
                                                >
                                                    Delete
                                                </Button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {departments.length === 0 && (
                        <div className="text-center py-8 text-gray-500">
                            {searchQuery
                                ? "No departments match your search"
                                : "No departments found"}
                        </div>
                    )}
                </div>
            )}

            {/* Pagination */}
            <div className="flex items-center justify-center space-x-2">
                <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
                    Previous
                </Button>
                <span className="text-sm text-gray-600">
                    Page {page} of {totalPages || 1}
                </span>
                <Button
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                >
                    Next
                </Button>
            </div>

            {/* Create Department Modal */}
            <Dialog open={showModal} onOpenChange={setShowModal}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Create Department</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 py-2">
                        {/* Department Name */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Department Name *</label>
                            <Input
                                placeholder="e.g., Engineering, Sales, HR"
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({ ...formData, name: e.target.value })
                                }
                                required
                                autoFocus
                            />
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Description</label>
                            <textarea
                                placeholder="Department description (optional)"
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        description: e.target.value,
                                    })
                                }
                                rows={3}
                                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
                            />
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 pt-4">
                            <Button type="submit" disabled={submitting} className="flex-1">
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Creating...
                                    </>
                                ) : (
                                    "Create"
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
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Department Modal */}
            <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Edit Department</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleEditSubmit} className="space-y-4 py-2">
                        {/* Department Name */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Department Name *</label>
                            <Input
                                placeholder="e.g., Engineering, Sales, HR"
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({ ...formData, name: e.target.value })
                                }
                                required
                                autoFocus
                            />
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Description</label>
                            <textarea
                                placeholder="Department description (optional)"
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        description: e.target.value,
                                    })
                                }
                                rows={3}
                                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
                            />
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 pt-4">
                            <Button type="submit" disabled={submitting} className="flex-1">
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Updating...
                                    </>
                                ) : (
                                    "Update Department"
                                )}
                            </Button>
                            <Button
                                type="button"
                                onClick={handleCloseEditModal}
                                variant="outline"
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Manage Department Heads Modal */}
            <Dialog
                open={!!headsDept}
                onOpenChange={(open) => {
                    if (!open) setHeadsDept(null);
                }}
            >
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>Department Heads — {headsDept?.name}</DialogTitle>
                    </DialogHeader>
                    <div className="py-2 space-y-4">
                        <p className="text-xs text-gray-500">
                            Heads (HODs) have full access over the employees and resources of this
                            department. A department can have one or more heads.
                        </p>

                        {headsLoading ? (
                            <div className="flex items-center justify-center h-24">
                                <Loader2 className="w-6 h-6 animate-spin" />
                            </div>
                        ) : (
                            <>
                                <div className="space-y-2">
                                    {heads.length === 0 ? (
                                        <p className="text-sm text-gray-500">
                                            No heads assigned yet.
                                        </p>
                                    ) : (
                                        heads.map((head) => (
                                            <div
                                                key={head.userId}
                                                className="flex items-center justify-between border rounded-md px-3 py-2"
                                            >
                                                <div>
                                                    <p className="font-medium text-sm">
                                                        {head.employee?.name || head.userId}
                                                    </p>
                                                    {head.employee?.jobTitle && (
                                                        <p className="text-xs text-gray-500">
                                                            {head.employee.jobTitle}
                                                        </p>
                                                    )}
                                                </div>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="text-red-600 border-red-300 hover:bg-red-50"
                                                    onClick={() => handleRemoveHead(head.userId)}
                                                >
                                                    Remove
                                                </Button>
                                            </div>
                                        ))
                                    )}
                                </div>

                                <div className="flex gap-2 pt-2 border-t">
                                    <select
                                        className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm"
                                        value={selectedHeadUserId}
                                        onChange={(e) => setSelectedHeadUserId(e.target.value)}
                                    >
                                        <option value="">Select an employee…</option>
                                        {employeeOptions
                                            .filter((e) => !headUserIds.has(e.userId))
                                            .map((e) => (
                                                <option key={e.userId} value={e.userId}>
                                                    {e.name}
                                                    {e.jobTitle ? ` — ${e.jobTitle}` : ""}
                                                </option>
                                            ))}
                                    </select>
                                    <Button
                                        onClick={handleAddHead}
                                        disabled={!selectedHeadUserId || headSubmitting}
                                    >
                                        {headSubmitting ? "Adding…" : "Add Head"}
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <DialogContent className="sm:max-w-[380px]">
                    <DialogHeader>
                        <DialogTitle>Delete Department</DialogTitle>
                    </DialogHeader>
                    <div className="py-2">
                        <p className="text-gray-700 text-sm mb-6">
                            Are you sure you want to delete this department? This action
                            cannot be undone.
                        </p>

                        <div className="flex gap-3">
                            <Button
                                onClick={actuallyDeleteDepartment}
                                variant="destructive"
                                className="flex-1"
                            >
                                Delete
                            </Button>
                            <Button
                                onClick={() => {
                                    setShowDeleteConfirm(false);
                                    setDeleteDeptId(null);
                                }}
                                variant="outline"
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}


