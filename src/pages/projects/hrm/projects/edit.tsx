import { useParams, useNavigate } from "@/pages/projects/hrm/router";
import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { projectsApi, departmentsApi, employeesApi } from "@/utils/hrmApi";
import { dedupeEmployeesByName } from "@/utils/dedupeEmployees";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft, ChevronDown, X } from "lucide-react";

interface Project {
  id: string;
  name: string;
  description?: string;
  status: "ACTIVE" | "COMPLETED" | "ARCHIVED";
  startDate?: string;
  endDate?: string;
  departmentId: string;
  members?: Array<{
    userId: string;
    isManager: boolean;
    role: string;
    user: {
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

interface Employee {
  id: string;
  userId: string;
  name: string;
  jobTitle: string;
}

export default function EditProjectPage() {
  const { orgId, projectId } = useParams<{
    orgId: string;
    projectId: string;
  }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departmentSearch, setDepartmentSearch] = useState<string>("");
  const [showDepartmentDropdown, setShowDepartmentDropdown] =
    useState<boolean>(false);
  const [memberSearch, setMemberSearch] = useState<string>("");
  const [showMemberDropdown, setShowMemberDropdown] = useState<boolean>(false);
  const [managerSearch, setManagerSearch] = useState<string>("");
  const [showManagerDropdown, setShowManagerDropdown] =
    useState<boolean>(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "ACTIVE" as "ACTIVE" | "COMPLETED" | "ARCHIVED",
    departmentId: "",
    startDateTime: "",
    endDateTime: "",
    memberIds: [] as string[],
    managerId: "",
  });
  const { toast } = useToast();

  // Refs for click-outside detection
  const memberDropdownRef = useRef<HTMLDivElement>(null);
  const managerDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        memberDropdownRef.current &&
        !memberDropdownRef.current.contains(event.target as Node)
      ) {
        setShowMemberDropdown(false);
      }
      if (
        managerDropdownRef.current &&
        !managerDropdownRef.current.contains(event.target as Node)
      ) {
        setShowManagerDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    fetchProjectDetails();
    fetchDepartments();
    fetchEmployees();
  }, [projectId, orgId]);

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      const response = await projectsApi.get(orgId!, projectId!);
      if (response.data.success) {
        const project: Project = response.data.data;

        const formatToDatetimeLocal = (dateString: string | undefined) => {
          if (!dateString) return "";
          const date = new Date(dateString);
          return date.toISOString().slice(0, 16);
        };

        setFormData({
          name: project.name,
          description: project.description || "",
          status: project.status,
          departmentId: project.departmentId,
          startDateTime: formatToDatetimeLocal(project.startDate),
          endDateTime: formatToDatetimeLocal(project.endDate),
          memberIds:
            project.members?.map((m) => m.user?.userId || m.userId) || [],
          managerId:
            project.members?.find((m) => m.isManager)?.user?.userId ||
            project.members?.find((m) => m.isManager)?.userId ||
            "",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to fetch project details",
        variant: "destructive",
      });
      navigate(`/dash/projects/${orgId}/hrm/projects/${projectId}`);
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

  const fetchEmployees = async () => {
    try {
      const response = await employeesApi.list(orgId!, 1, 100);
      if (response.data.success) {
        setEmployees(dedupeEmployeesByName(response.data.data || []));
      }
    } catch (error) {
      console.error("Failed to fetch employees:", error);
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
    return getAvailableEmployees().filter((emp) =>
      emp.name.toLowerCase().includes(memberSearch.toLowerCase()),
    );
  };

  const getFilteredManagerEmployees = () => {
    return formData.memberIds
      .map((id) => employees.find((e) => e.userId === id))
      .filter(
        (emp) =>
          emp && emp.name.toLowerCase().includes(managerSearch.toLowerCase()),
      );
  };

  const filteredDepartments = departments.filter((dept) =>
    dept.name.toLowerCase().includes(departmentSearch.toLowerCase()),
  );

  const selectedDepartment = departments.find(
    (d) => d.id === formData.departmentId,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.departmentId) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (formData.startDateTime && formData.endDateTime) {
      if (new Date(formData.startDateTime) > new Date(formData.endDateTime)) {
        toast({
          title: "Error",
          description: "Start date and time must be before end date and time",
          variant: "destructive",
        });
        return;
      }
    }

    try {
      setSubmitting(true);

      // Convert datetime-local format to ISO datetime format
      const submitData: any = {
        name: formData.name,
        description: formData.description,
        status: formData.status,
        startDate: formData.startDateTime
          ? new Date(formData.startDateTime + ":00Z").toISOString()
          : undefined,
        endDate: formData.endDateTime
          ? new Date(formData.endDateTime + ":00Z").toISOString()
          : undefined,
        memberIds: formData.memberIds,
        managerId: formData.managerId || undefined,
      };

      await projectsApi.update(orgId!, projectId!, submitData);

      toast({
        title: "Success",
        description: "Project updated successfully",
      });
      navigate(`/dash/projects/${orgId}/hrm/projects/${projectId}`);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-2 mb-6">
        <Button
          variant="ghost"
          onClick={() =>
            navigate(`/dash/projects/${orgId}/hrm/projects/${projectId}`)
          }
          className="text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <h1 className="text-3xl font-bold">Edit Project</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">
            Project Name *
          </label>
          <Input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Project name"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Department *</label>
          <div className="relative">
            <div
              className="w-full border rounded-md px-3 py-2 flex items-center justify-between cursor-pointer bg-white hover:bg-gray-50"
              onClick={() => setShowDepartmentDropdown(!showDepartmentDropdown)}
            >
              <span className="text-sm">
                {selectedDepartment?.name || "Select a departmenti"}
              </span>
              <ChevronDown className="w-4 h-4" />
            </div>

            {showDepartmentDropdown && (
              <div className="absolute top-full left-0 right-0 mt-1 border rounded-md bg-white shadow-lg z-10">
                <Input
                  type="text"
                  placeholder="Search departments..."
                  value={departmentSearch}
                  onChange={(e) => setDepartmentSearch(e.target.value)}
                  className="border-b rounded-none"
                />
                <div className="max-h-48 overflow-y-auto">
                  {filteredDepartments.length > 0 ? (
                    filteredDepartments.map((dept) => (
                      <div
                        key={dept.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            departmentId: dept.id,
                          });
                          setShowDepartmentDropdown(false);
                          setDepartmentSearch("");
                        }}
                      >
                        {dept.name}
                      </div>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-gray-500">
                      No departments found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Description</label>
          <textarea
            className="w-full border rounded-md px-3 py-2"
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            placeholder="Project description..."
            rows={4}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Status</label>
          <select
            className="w-full border rounded-md px-3 py-2"
            value={formData.status}
            onChange={(e) =>
              setFormData({
                ...formData,
                status: e.target.value as "ACTIVE" | "COMPLETED" | "ARCHIVED",
              })
            }
          >
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Start Date & Time
              </label>
              <Input
                type="datetime-local"
                value={formData.startDateTime}
                onChange={(e) =>
                  setFormData({ ...formData, startDateTime: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                End Date & Time
              </label>
              <Input
                type="datetime-local"
                value={formData.endDateTime}
                onChange={(e) =>
                  setFormData({ ...formData, endDateTime: e.target.value })
                }
              />
            </div>
          </div>
        </div>

        {/* Team Members Section */}
        <div className="border-t pt-4 mt-6">
          <h3 className="text-lg font-semibold mb-4">Team Members</h3>

          {/* Add Members */}
          <div className="mb-6" ref={memberDropdownRef}>
            <label className="block text-sm font-medium mb-2">
              Add Team Members
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50 min-h-[40px]"
              >
                <span className="text-gray-700">
                  {getAvailableEmployees().length > 0
                    ? "Select employees to add"
                    : "All available employees added"}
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
                            setMemberSearch("");
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm text-gray-900"
                        >
                          {emp.name}
                          <span className="block text-xs text-gray-500">
                            {emp.jobTitle}
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-gray-500">
                        {memberSearch
                          ? "No employees found"
                          : "All employees already added"}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Project Manager */}
          {getSelectedMembers().length > 0 && (
            <div className="mb-6" ref={managerDropdownRef}>
              <label className="block text-sm font-medium mb-2">
                Project Manager
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowManagerDropdown(!showManagerDropdown)}
                  className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50 min-h-[40px]"
                >
                  <span className="text-gray-700">
                    {formData.managerId &&
                      employees.find((e) => e.userId === formData.managerId)
                        ?.name}
                    {!formData.managerId && "Select project manager"}
                  </span>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>

                {showManagerDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                    <div className="p-2 border-b">
                      <Input
                        type="text"
                        placeholder="Search managers..."
                        value={managerSearch}
                        onChange={(e) => setManagerSearch(e.target.value)}
                        className="text-sm"
                        autoFocus
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, managerId: "" });
                        setShowManagerDropdown(false);
                        setManagerSearch("");
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm text-gray-900 border-b"
                    >
                      None
                    </button>
                    <div className="max-h-48 overflow-y-auto">
                      {getFilteredManagerEmployees().length > 0 ? (
                        getFilteredManagerEmployees().map((emp) =>
                          emp ? (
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
                              className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm text-gray-900"
                            >
                              {emp.name}
                              <span className="block text-xs text-gray-500">
                                {emp.jobTitle}
                              </span>
                            </button>
                          ) : null,
                        )
                      ) : (
                        <div className="px-3 py-2 text-sm text-gray-500">
                          {managerSearch
                            ? "No employees found"
                            : "No team members available"}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Selected Members List */}
          {getSelectedMembers().length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm font-medium mb-3">Team Members</p>
              <div className="space-y-2">
                {getSelectedMembers().map((member) => (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between bg-white p-3 rounded border"
                  >
                    <div>
                      <p className="font-medium">{member.name}</p>
                      <p className="text-xs text-gray-500">{member.jobTitle}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {formData.managerId === member.userId && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded">
                          Manager
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member.userId)}
                        className="text-gray-500 hover:text-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-6">
          <Button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Update Project
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              navigate(`/dash/projects/${orgId}/hrm/projects/${projectId}`)
            }
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
