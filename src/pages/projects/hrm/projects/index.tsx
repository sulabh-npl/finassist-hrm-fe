import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "@/pages/projects/hrm/router";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  projectsApi,
  departmentsApi,
  employeesApi,
  categoriesApi,
} from "@/utils/hrmApi";
import { dedupeEmployeesByName } from "@/utils/dedupeEmployees";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { useAuth } from "@/providers/auth-provider";
import { Loader2, Edit, X, ChevronDown } from "lucide-react";

interface Project {
  id: string;
  name: string;
  description?: string;
  status: "ACTIVE" | "COMPLETED" | "ARCHIVED";
  startDate?: string;
  endDate?: string;
  departmentId?: string;
  members?: Array<{
    userId: string;
    isManager: boolean;
    user?: {
      userId?: string;
      name: string;
      jobTitle: string;
    };
  }>;
}

interface Department {
  id: string;
  name: string;
}

interface Category {
  id: string;
  name: string;
  description?: string;
}

interface Employee {
  id: string;
  userId: string;
  name: string;
  jobTitle: string;
}

export default function ProjectsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access, user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(10);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [departmentSearch, setDepartmentSearch] = useState<string>("");
  const [showDepartmentDropdown, setShowDepartmentDropdown] =
    useState<boolean>(false);
  const [editDepartmentSearch, setEditDepartmentSearch] = useState<string>("");
  const [showEditDepartmentDropdown, setShowEditDepartmentDropdown] =
    useState<boolean>(false);
  const [categorySearch, setCategorySearch] = useState<string>("");
  const [showCategoryDropdown, setShowCategoryDropdown] =
    useState<boolean>(false);
  const [editCategorySearch, setEditCategorySearch] = useState<string>("");
  const [showEditCategoryDropdown, setShowEditCategoryDropdown] =
    useState<boolean>(false);
  const [memberSearch, setMemberSearch] = useState<string>("");
  const [showMemberDropdown, setShowMemberDropdown] = useState<boolean>(false);
  const [managerSearch, setManagerSearch] = useState<string>("");
  const [showManagerDropdown, setShowManagerDropdown] =
    useState<boolean>(false);
  const [editMemberSearch, setEditMemberSearch] = useState<string>("");
  const [showEditMemberDropdown, setShowEditMemberDropdown] =
    useState<boolean>(false);
  const [editManagerSearch, setEditManagerSearch] = useState<string>("");
  const [showEditManagerDropdown, setShowEditManagerDropdown] =
    useState<boolean>(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "ACTIVE",
    departmentId: "",
    categoryId: "",
    startDate: "",
    endDate: "",
    memberIds: [] as string[],
    managerId: "",
  });
  const [editFormData, setEditFormData] = useState<{
    name: string;
    description: string;
    status: "ACTIVE" | "COMPLETED" | "ARCHIVED";
    departmentId: string;
    categoryId: string;
    startDate: string;
    endDate: string;
    memberIds: string[];
    managerId: string;
  }>({
    name: "",
    description: "",
    status: "ACTIVE",
    departmentId: "",
    categoryId: "",
    startDate: "",
    endDate: "",
    memberIds: [],
    managerId: "",
  });
  const { toast } = useToast();

  // Refs for click-outside detection
  const createManagerDropdownRef = useRef<HTMLDivElement>(null);
  const createMemberDropdownRef = useRef<HTMLDivElement>(null);
  const editManagerDropdownRef = useRef<HTMLDivElement>(null);
  const editMemberDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        createManagerDropdownRef.current &&
        !createManagerDropdownRef.current.contains(event.target as Node)
      ) {
        setShowManagerDropdown(false);
      }
      if (
        createMemberDropdownRef.current &&
        !createMemberDropdownRef.current.contains(event.target as Node)
      ) {
        setShowMemberDropdown(false);
      }
      if (
        editManagerDropdownRef.current &&
        !editManagerDropdownRef.current.contains(event.target as Node)
      ) {
        setShowEditManagerDropdown(false);
      }
      if (
        editMemberDropdownRef.current &&
        !editMemberDropdownRef.current.contains(event.target as Node)
      ) {
        setShowEditMemberDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Determine admin status based on access level from /api/orgs endpoint
  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  const canEditProject = (project: Project) => {
    if (isAdmin) return true;
    if (!user?.id) return false;
    return !!project.members?.some(
      (member) =>
        member.isManager && (member.user?.userId || member.userId) === user.id,
    );
  };

  useEffect(() => {
    fetchProjects();
  }, [page, statusFilter, searchTerm]);

  useEffect(() => {
    if (showCreateModal || showEditModal) {
      fetchDepartments();
      fetchCategories();
      if (showCreateModal) {
        fetchEmployees();
      }
    }
  }, [showCreateModal, showEditModal]);

  const fetchEmployees = async () => {
    try {
      const response = await employeesApi.list(orgId!, 1, 100);
      const rawEmployees = response.data?.data || [];
      setEmployees(dedupeEmployeesByName(rawEmployees));
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    }
  };

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const filters: any = {};
      if (statusFilter) filters.status = statusFilter;
      if (searchTerm) filters.search = searchTerm;
      const response = await projectsApi.list(orgId!, page, limit, filters);
      if (response.data.success) {
        setProjects(response.data.data);
        setTotal(response.data.pagination.total);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to fetch projects",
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
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch departments",
        variant: "destructive",
      });
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await categoriesApi.list(orgId!, 1, 100);
      if (response.data.success) {
        setCategories(response.data.data);
      }
    } catch (error: any) {
      console.error("Failed to fetch categories:", error);
      // Don't show error toast for categories to avoid spam
    }
  };

  const handleAddMember = (userId: string) => {
    if (!formData.memberIds.includes(userId)) {
      setFormData({
        ...formData,
        memberIds: [...formData.memberIds, userId],
      });
    }
  };

  const handleRemoveMember = (userId: string) => {
    setFormData({
      ...formData,
      memberIds: formData.memberIds.filter((id) => id !== userId),
      managerId: formData.managerId === userId ? "" : formData.managerId,
    });
  };

  const getAvailableEmployees = () => {
    return employees.filter(
      (emp) =>
        !formData.memberIds.includes(emp.userId) &&
        emp.userId !== formData.managerId,
    );
  };

  const getSelectedMembers = () => {
    return employees.filter((emp) => formData.memberIds.includes(emp.userId));
  };

  const getFilteredAvailableEmployees = () => {
    const available = getAvailableEmployees();
    if (!memberSearch) return available;
    return available.filter(
      (emp) =>
        emp.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
        emp.jobTitle.toLowerCase().includes(memberSearch.toLowerCase()),
    );
  };

  const getEditAvailableEmployees = () => {
    return employees.filter(
      (emp) =>
        !editFormData.memberIds.includes(emp.userId) &&
        emp.userId !== editFormData.managerId,
    );
  };

  const getEditSelectedMembers = () => {
    return employees.filter((emp) =>
      editFormData.memberIds.includes(emp.userId),
    );
  };

  const getFilteredEditAvailableEmployees = () => {
    const available = getEditAvailableEmployees();
    if (!editMemberSearch) return available;
    return available.filter(
      (emp) =>
        emp.name.toLowerCase().includes(editMemberSearch.toLowerCase()) ||
        emp.jobTitle.toLowerCase().includes(editMemberSearch.toLowerCase()),
    );
  };

  const getFilteredEmployeesForManager = () => {
    if (!managerSearch) return employees;
    return employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(managerSearch.toLowerCase()) ||
        emp.jobTitle.toLowerCase().includes(managerSearch.toLowerCase()),
    );
  };

  const getFilteredEditEmployeesForManager = () => {
    if (!editManagerSearch) return employees;
    return employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(editManagerSearch.toLowerCase()) ||
        emp.jobTitle.toLowerCase().includes(editManagerSearch.toLowerCase()),
    );
  };

  const handleEditAddMember = (userId: string) => {
    if (!editFormData.memberIds.includes(userId)) {
      setEditFormData({
        ...editFormData,
        memberIds: [...editFormData.memberIds, userId],
      });
    }
  };

  const handleEditRemoveMember = (userId: string) => {
    setEditFormData({
      ...editFormData,
      memberIds: editFormData.memberIds.filter((id) => id !== userId),
      managerId:
        editFormData.managerId === userId ? "" : editFormData.managerId,
    });
  };

  const handleOpenEditModal = (project: Project) => {
    setEditingProjectId(project.id);
    const memberIds =
      project.members?.map((m) => m.user?.userId || m.userId) || [];
    const managerId =
      project.members?.find((m) => m.isManager)?.user?.userId ||
      project.members?.find((m) => m.isManager)?.userId ||
      "";
    setEditFormData({
      name: project.name,
      description: project.description || "",
      status: project.status,
      departmentId: project.departmentId || "",
      categoryId: (project as any).categoryId || "",
      startDate: project.startDate
        ? new Date(project.startDate).toISOString().split("T")[0]
        : "",
      endDate: project.endDate
        ? new Date(project.endDate).toISOString().split("T")[0]
        : "",
      memberIds,
      managerId,
    });
    setShowEditModal(true);
  };

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !editFormData.name.trim() ||
      !editFormData.departmentId ||
      !editFormData.categoryId
    ) {
      toast({
        title: "Error",
        description:
          "Please fill in all required fields (Name, Department, Category)",
        variant: "destructive",
      });
      return;
    }

    if (editFormData.startDate && editFormData.endDate) {
      if (new Date(editFormData.startDate) > new Date(editFormData.endDate)) {
        toast({
          title: "Error",
          description: "Start date must be before end date",
          variant: "destructive",
        });
        return;
      }
    }

    try {
      setSubmitting(true);

      const submitData = {
        name: editFormData.name,
        description: editFormData.description,
        status: editFormData.status,
        departmentId: editFormData.departmentId,
        categoryId: editFormData.categoryId,
        startDate: editFormData.startDate
          ? new Date(editFormData.startDate + "T00:00:00Z").toISOString()
          : undefined,
        endDate: editFormData.endDate
          ? new Date(editFormData.endDate + "T23:59:59Z").toISOString()
          : undefined,
        memberIds: editFormData.memberIds,
        managerId: editFormData.managerId || undefined,
      };

      await projectsApi.update(orgId!, editingProjectId!, submitData);

      toast({
        title: "Success",
        description: "Project updated successfully",
      });
      setShowEditModal(false);
      setEditingProjectId(null);
      setEditDepartmentSearch("");
      setEditCategorySearch("");
      setPage(1);
      fetchProjects();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to update project",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.departmentId ||
      !formData.categoryId
    ) {
      toast({
        title: "Error",
        description:
          "Please fill in all required fields (Name, Department, Category)",
        variant: "destructive",
      });
      return;
    }

    if (formData.startDate && formData.endDate) {
      if (new Date(formData.startDate) > new Date(formData.endDate)) {
        toast({
          title: "Error",
          description: "Start date must be before end date",
          variant: "destructive",
        });
        return;
      }
    }

    try {
      setSubmitting(true);

      // Convert dates to ISO datetime format
      const submitData = {
        ...formData,
        startDate: formData.startDate
          ? new Date(formData.startDate + "T00:00:00Z").toISOString()
          : undefined,
        endDate: formData.endDate
          ? new Date(formData.endDate + "T23:59:59Z").toISOString()
          : undefined,
      };

      await projectsApi.create(orgId!, submitData);
      toast({
        title: "Success",
        description: "Project created successfully",
      });
      setShowCreateModal(false);
      setFormData({
        name: "",
        description: "",
        status: "ACTIVE",
        departmentId: "",
        categoryId: "",
        startDate: "",
        endDate: "",
        memberIds: [],
        managerId: "",
      });
      setDepartmentSearch("");
      setCategorySearch("");
      setPage(1);
      fetchProjects();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to create project",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDepartments = departments.filter((dept) =>
    dept.name.toLowerCase().includes(departmentSearch.toLowerCase()),
  );

  const selectedDepartment = departments.find(
    (d) => d.id === formData.departmentId,
  );

  const editSelectedDepartment = departments.find(
    (d) => d.id === editFormData.departmentId,
  );

  const editFilteredDepartments = departments.filter((dept) =>
    dept.name.toLowerCase().includes(editDepartmentSearch.toLowerCase()),
  );

  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(categorySearch.toLowerCase()),
  );

  const selectedCategory = categories.find((c) => c.id === formData.categoryId);

  const editSelectedCategory = categories.find(
    (c) => c.id === editFormData.categoryId,
  );

  const editFilteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(editCategorySearch.toLowerCase()),
  );

  const totalPages = Math.ceil(total / limit);
  const getStatusBadge = (status: string) => {
    const styles = {
      ACTIVE: "bg-green-100 text-green-800",
      COMPLETED: "bg-blue-100 text-blue-800",
      ARCHIVED: "bg-gray-100 text-gray-800",
    };
    return styles[status as keyof typeof styles] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Projects</h1>
        {isAdmin && (
          <Button onClick={() => setShowCreateModal(true)}>
            + Create Project
          </Button>
        )}
      </div>

      <div className="flex gap-2 flex-col md:flex-row">
        <Input
          type="text"
          placeholder="Search by project name..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setPage(1);
          }}
          className="flex-1"
        />
        <select
          className="border rounded-md px-3 py-2"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left font-semibold">Name</th>
                <th className="px-6 py-3 text-left font-semibold">
                  Description
                </th>
                <th className="px-6 py-3 text-left font-semibold">Status</th>
                <th className="px-6 py-3 text-left font-semibold">
                  Assigned To
                </th>
                <th className="px-6 py-3 text-left font-semibold">
                  Start Date
                </th>
                <th className="px-6 py-3 text-left font-semibold">End Date</th>
                {(isAdmin || projects.some(canEditProject)) && (
                  <th className="px-6 py-3 text-left font-semibold">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr
                  key={project.id}
                  className="border-b hover:bg-gray-50 cursor-pointer"
                  onClick={() =>
                    navigate(
                      `/dash/projects/${orgId}/hrm/projects/${project.id}`,
                    )
                  }
                >
                  <td className="px-6 py-4 font-medium">{project.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                    {project.description || "-"}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(
                        project.status,
                      )}`}
                    >
                      {project.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <span className="text-gray-700">
                      {project.members && project.members.length > 0
                        ? `${project.members.length} member${project.members.length !== 1 ? "s" : ""}`
                        : "No members"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {project.startDate
                      ? new Date(project.startDate).toLocaleDateString()
                      : "-"}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {project.endDate
                      ? new Date(project.endDate).toLocaleDateString()
                      : "-"}
                  </td>
                  {(isAdmin || projects.some(canEditProject)) && (
                    <td className="px-6 py-4">
                      {canEditProject(project) && (
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleOpenEditModal(project);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {projects.length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">No projects found</div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-center space-x-2">
        <Button
          variant="outline"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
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

      {/* Create Project Modal */}
      {showCreateModal &&
        createPortal(
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-4 z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-6 border-b bg-white sticky top-0">
                <h2 className="text-xl font-bold">Create Project</h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleCreateProject} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Project Name *
                  </label>
                  <Input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="Project name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Department *
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setShowDepartmentDropdown(!showDepartmentDropdown)
                      }
                      className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50"
                    >
                      <span className="text-gray-700">
                        {selectedDepartment
                          ? selectedDepartment.name
                          : "Select a departmentj"}
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {showDepartmentDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                        <div className="p-2 border-b">
                          <Input
                            type="text"
                            placeholder="Search departments..."
                            value={departmentSearch}
                            onChange={(e) =>
                              setDepartmentSearch(e.target.value)
                            }
                            className="text-sm"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {filteredDepartments.length > 0 ? (
                            filteredDepartments.map((dept) => (
                              <button
                                key={dept.id}
                                type="button"
                                onClick={() => {
                                  setFormData({
                                    ...formData,
                                    departmentId: dept.id,
                                  });
                                  setShowDepartmentDropdown(false);
                                  setDepartmentSearch("");
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                              >
                                {dept.name}
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No departments found
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {!selectedDepartment && formData.departmentId && (
                    <p className="text-xs text-red-600 mt-1">
                      Department is required
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Category *
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setShowCategoryDropdown(!showCategoryDropdown)
                      }
                      className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50"
                    >
                      <span className="text-gray-700">
                        {selectedCategory
                          ? selectedCategory.name
                          : "Select a category"}
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {showCategoryDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                        <div className="p-2 border-b">
                          <Input
                            type="text"
                            placeholder="Search categories..."
                            value={categorySearch}
                            onChange={(e) => setCategorySearch(e.target.value)}
                            className="text-sm"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {filteredCategories.length > 0 ? (
                            filteredCategories.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  setFormData({
                                    ...formData,
                                    categoryId: cat.id,
                                  });
                                  setShowCategoryDropdown(false);
                                  setCategorySearch("");
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                              >
                                {cat.name}
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No categories available. Please create categories
                              first in the Categories settings.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {!selectedCategory && formData.categoryId && (
                    <p className="text-xs text-red-600 mt-1">
                      Category is required
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    className="w-full border rounded-md px-3 py-2 text-sm"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Project description..."
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Status
                  </label>
                  <select
                    className="w-full border rounded-md px-3 py-2 text-sm"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Start Date
                    </label>
                    <Input
                      type="date"
                      value={formData.startDate}
                      onChange={(e) =>
                        setFormData({ ...formData, startDate: e.target.value })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      End Date
                    </label>
                    <Input
                      type="date"
                      value={formData.endDate}
                      onChange={(e) =>
                        setFormData({ ...formData, endDate: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Manager
                  </label>
                  <div className="relative mb-2" ref={createManagerDropdownRef}>
                    <button
                      type="button"
                      onClick={() =>
                        setShowManagerDropdown(!showManagerDropdown)
                      }
                      className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50"
                    >
                      <span className="text-gray-700">
                        {formData.managerId
                          ? employees.find(
                              (e) => e.userId === formData.managerId,
                            )?.name
                          : "Select Manager"}
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {showManagerDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                        <div className="p-2 border-b">
                          <Input
                            type="text"
                            placeholder="Search employees..."
                            value={managerSearch}
                            onChange={(e) => setManagerSearch(e.target.value)}
                            className="text-sm"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {getFilteredEmployeesForManager().length > 0 ? (
                            getFilteredEmployeesForManager().map((emp) => (
                              <button
                                key={emp.userId}
                                type="button"
                                onClick={() => {
                                  setFormData({
                                    ...formData,
                                    managerId: emp.userId,
                                  });
                                  setShowManagerDropdown(false);
                                  setManagerSearch("");
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                              >
                                <div className="font-medium">{emp.name}</div>
                                <div className="text-xs text-gray-600">
                                  {emp.jobTitle}
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No employees found
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {formData.managerId && (
                    <div className="flex items-center justify-between bg-gray-100 rounded px-2 py-1 text-sm">
                      <span>
                        {
                          employees.find((e) => e.userId === formData.managerId)
                            ?.name
                        }
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({ ...formData, managerId: "" })
                        }
                        className="text-red-500 hover:text-red-700 ml-2"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Project Members
                  </label>
                  <div className="relative mb-2" ref={createMemberDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                      className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50"
                    >
                      <span className="text-gray-700">
                        {formData.memberIds.length > 0
                          ? `${formData.memberIds.length} member(s) selected`
                          : "+ Add Team Member"}
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {showMemberDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                        <div className="p-2 border-b">
                          <Input
                            type="text"
                            placeholder="Search employees..."
                            value={memberSearch}
                            onChange={(e) => setMemberSearch(e.target.value)}
                            className="text-sm"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {getFilteredAvailableEmployees().length > 0 ? (
                            getFilteredAvailableEmployees().map((emp) => (
                              <button
                                key={emp.userId}
                                type="button"
                                onClick={() => {
                                  handleAddMember(emp.userId);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                              >
                                <div className="font-medium">{emp.name}</div>
                                <div className="text-xs text-gray-600">
                                  {emp.jobTitle}
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No employees available
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {formData.memberIds.length > 0 ? (
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {getSelectedMembers().map((emp) => (
                        <div
                          key={emp.userId}
                          className="flex items-center justify-between bg-gray-100 rounded px-2 py-1 text-sm"
                        >
                          <span>{emp.name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(emp.userId)}
                            className="text-red-500 hover:text-red-700 ml-2"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500">
                      No members added yet
                    </p>
                  )}
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="flex-1"
                  >
                    {submitting && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Create Project
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setShowCreateModal(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Edit Project Modal */}
      {showEditModal &&
        createPortal(
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-4 z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-6 border-b bg-white sticky top-0">
                <h2 className="text-xl font-bold">Edit Project</h2>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingProjectId(null);
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleUpdateProject} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Project Name *
                  </label>
                  <Input
                    type="text"
                    value={editFormData.name}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, name: e.target.value })
                    }
                    placeholder="Project name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Department *
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setShowEditDepartmentDropdown(
                          !showEditDepartmentDropdown,
                        )
                      }
                      className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50"
                    >
                      <span className="text-gray-700">
                        {editSelectedDepartment
                          ? editSelectedDepartment.name
                          : "Select a department"}
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {showEditDepartmentDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                        <div className="p-2 border-b">
                          <Input
                            type="text"
                            placeholder="Search departments..."
                            value={editDepartmentSearch}
                            onChange={(e) =>
                              setEditDepartmentSearch(e.target.value)
                            }
                            className="text-sm"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {editFilteredDepartments.length > 0 ? (
                            editFilteredDepartments.map((dept) => (
                              <button
                                key={dept.id}
                                type="button"
                                onClick={() => {
                                  setEditFormData({
                                    ...editFormData,
                                    departmentId: dept.id,
                                  });
                                  setShowEditDepartmentDropdown(false);
                                  setEditDepartmentSearch("");
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                              >
                                {dept.name}
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No departments found
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Category *
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setShowEditCategoryDropdown(!showEditCategoryDropdown)
                      }
                      className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50"
                    >
                      <span className="text-gray-700">
                        {editSelectedCategory
                          ? editSelectedCategory.name
                          : "Select a category"}
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {showEditCategoryDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                        <div className="p-2 border-b">
                          <Input
                            type="text"
                            placeholder="Search categories..."
                            value={editCategorySearch}
                            onChange={(e) =>
                              setEditCategorySearch(e.target.value)
                            }
                            className="text-sm"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {editFilteredCategories.length > 0 ? (
                            editFilteredCategories.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  setEditFormData({
                                    ...editFormData,
                                    categoryId: cat.id,
                                  });
                                  setShowEditCategoryDropdown(false);
                                  setEditCategorySearch("");
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                              >
                                {cat.name}
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No categories available. Please create categories
                              first in the Categories settings.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    className="w-full border rounded-md px-3 py-2 text-sm"
                    value={editFormData.description}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        description: e.target.value,
                      })
                    }
                    placeholder="Project description..."
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Status
                  </label>
                  <select
                    className="w-full border rounded-md px-3 py-2 text-sm"
                    value={editFormData.status}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        status: e.target.value as
                          | "ACTIVE"
                          | "COMPLETED"
                          | "ARCHIVED",
                      })
                    }
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Start Date
                    </label>
                    <Input
                      type="date"
                      value={editFormData.startDate}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          startDate: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      End Date
                    </label>
                    <Input
                      type="date"
                      value={editFormData.endDate}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          endDate: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Manager
                  </label>
                  <div className="relative mb-2" ref={editManagerDropdownRef}>
                    <button
                      type="button"
                      onClick={() =>
                        setShowEditManagerDropdown(!showEditManagerDropdown)
                      }
                      className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50"
                    >
                      <span className="text-gray-700">
                        {editFormData.managerId
                          ? employees.find(
                              (e) => e.userId === editFormData.managerId,
                            )?.name
                          : "Select Manager"}
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {showEditManagerDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                        <div className="p-2 border-b">
                          <Input
                            type="text"
                            placeholder="Search employees..."
                            value={editManagerSearch}
                            onChange={(e) =>
                              setEditManagerSearch(e.target.value)
                            }
                            className="text-sm"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {getFilteredEditEmployeesForManager().length > 0 ? (
                            getFilteredEditEmployeesForManager().map((emp) => (
                              <button
                                key={emp.userId}
                                type="button"
                                onClick={() => {
                                  setEditFormData({
                                    ...editFormData,
                                    managerId: emp.userId,
                                  });
                                  setShowEditManagerDropdown(false);
                                  setEditManagerSearch("");
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                              >
                                <div className="font-medium">{emp.name}</div>
                                <div className="text-xs text-gray-600">
                                  {emp.jobTitle}
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No employees found
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {editFormData.managerId && (
                    <div className="flex items-center justify-between bg-gray-100 rounded px-2 py-1 text-sm">
                      <span>
                        {
                          employees.find(
                            (e) => e.userId === editFormData.managerId,
                          )?.name
                        }
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditFormData({ ...editFormData, managerId: "" })
                        }
                        className="text-red-500 hover:text-red-700 ml-2"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Project Members
                  </label>
                  <div className="relative mb-2" ref={editMemberDropdownRef}>
                    <button
                      type="button"
                      onClick={() =>
                        setShowEditMemberDropdown(!showEditMemberDropdown)
                      }
                      className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50"
                    >
                      <span className="text-gray-700">
                        {editFormData.memberIds.length > 0
                          ? `${editFormData.memberIds.length} member(s) selected`
                          : "+ Add Team Member"}
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {showEditMemberDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                        <div className="p-2 border-b">
                          <Input
                            type="text"
                            placeholder="Search employees..."
                            value={editMemberSearch}
                            onChange={(e) =>
                              setEditMemberSearch(e.target.value)
                            }
                            className="text-sm"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {getFilteredEditAvailableEmployees().length > 0 ? (
                            getFilteredEditAvailableEmployees().map((emp) => (
                              <button
                                key={emp.userId}
                                type="button"
                                onClick={() => {
                                  handleEditAddMember(emp.userId);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                              >
                                <div className="font-medium">{emp.name}</div>
                                <div className="text-xs text-gray-600">
                                  {emp.jobTitle}
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No employees available
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {editFormData.memberIds.length > 0 ? (
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {getEditSelectedMembers().map((emp) => (
                        <div
                          key={emp.userId}
                          className="flex items-center justify-between bg-gray-100 rounded px-2 py-1 text-sm"
                        >
                          <span>{emp.name}</span>
                          <button
                            type="button"
                            onClick={() => handleEditRemoveMember(emp.userId)}
                            className="text-red-500 hover:text-red-700 ml-2"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500">
                      No members added yet
                    </p>
                  )}
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="flex-1"
                  >
                    {submitting && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Update Project
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setShowEditModal(false);
                      setEditingProjectId(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
