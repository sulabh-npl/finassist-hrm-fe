import {
  useParams,
  useNavigate,
  useLocation,
} from "@/pages/projects/hrm/router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  tasksApi,
  projectsApi,
  departmentsApi,
  employeesApi,
  manualPointsApi,
  categoriesApi,
} from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { Loader2, ChevronDown, X, ArrowLeft } from "lucide-react";

interface Project {
  id: string;
  name: string;
  endDate?: string;
}

interface Employee {
  id: string;
  userId: string;
  jobTitle?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

interface ManualPoints {
  id: string;
  title: string;
  points: number;
  description?: string;
  canEmployeeAssign?: boolean;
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

export default function CreateTaskPage() {
  const { orgId, taskId } = useParams<{ orgId: string; taskId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialProjectId = searchParams.get("projectId");
  const mode = searchParams.get("mode");
  const isEditMode = !!taskId;

  const [submitting, setSubmitting] = useState(false);
  const [loadingManualPoints, setLoadingManualPoints] = useState(false);
  const [taskType, setTaskType] = useState<"project" | "department">(
    mode === "department" || !initialProjectId ? "department" : "project",
  );
  const [projects, setProjects] = useState<Project[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [manualPoints, setManualPoints] = useState<ManualPoints[]>([]);
  const [projectSearch, setProjectSearch] = useState<string>("");
  const [employeeSearch, setEmployeeSearch] = useState<string>("");
  const [showProjectDropdown, setShowProjectDropdown] =
    useState<boolean>(false);
  const [showEmployeeDropdown, setShowEmployeeDropdown] =
    useState<boolean>(false);
  const [selectedEmployees, setSelectedEmployees] = useState<Employee[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "TODO",
    priority: "MEDIUM",
    projectId: initialProjectId || "",
    departmentId: "",
    categoryId: "",
    manualPointsId: "",
    isRecurring: mode === "department",
    isAvailable: mode === "department",
    recurrencePattern: "WEEKLY",
    startDateTime: "",
    dueDateTime: "",
  });
  const { toast } = useToast();
  const { user } = useAuth();
  const { can } = useHrmAccess();

  // Admins, HODs, or anyone granted MANAGE_TASKS can assign tasks to others.
  const isAdmin = can("MANAGE_TASKS");

  const getEmployeeDisplayName = (employee: Employee) => {
    const fullName =
      `${employee.firstName || ""} ${employee.lastName || ""}`.trim();
    return fullName || employee.name || employee.email || "Unknown";
  };

  const getEmployeeJobTitle = (employee: Employee) => {
    return employee.jobTitle?.trim() || "No job title";
  };

  // Fetch projects, employees, and manual points on mount
  useEffect(() => {
    fetchProjects();
    fetchDepartments();
    fetchEmployees();
    fetchCategories();
    fetchManualPoints();
  }, [orgId, user?.id]);

  useEffect(() => {
    if (isEditMode && orgId && taskId) {
      fetchTaskDetails(taskId);
    }
  }, [isEditMode, orgId, taskId]);

  const fetchTaskDetails = async (id: string) => {
    try {
      const response = await tasksApi.get(orgId!, id);
      if (!response.data?.success) return;

      const task = response.data.data;
      const formatToDatetimeLocal = (dateString: string) => {
        if (!dateString) return "";
        const date = new Date(dateString);
        return date.toISOString().slice(0, 16);
      };

      setFormData((prev) => ({
        ...prev,
        title: task.title || "",
        description: task.description || "",
        status: task.status || "TODO",
        priority: task.priority || "MEDIUM",
        projectId: task.projectId || "",
        departmentId: task.departmentId || "",
        categoryId: task.categoryId || "",
        manualPointsId: task.manualPointsId || "",
        isRecurring: !!task.isRecurring,
        isAvailable: !!task.isAvailable,
        recurrencePattern: task.recurrencePattern || "WEEKLY",
        startDateTime: formatToDatetimeLocal(task.startDate || ""),
        dueDateTime: formatToDatetimeLocal(task.dueDate || ""),
      }));

      const assignments = task.assignments || [];
      const assignmentEmployees: Employee[] = assignments
        .map((assignment: any) => {
          const userId = assignment.userId || assignment.user?.userId;
          if (!userId) return null;
          return {
            id: assignment.user?.id || userId,
            userId,
            jobTitle: assignment.user?.jobTitle,
            name: assignment.user?.name,
            firstName: assignment.user?.firstName,
            lastName: assignment.user?.lastName,
            email: assignment.user?.email,
          };
        })
        .filter(Boolean);

      setSelectedEmployees(assignmentEmployees);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to fetch task details",
        variant: "destructive",
      });
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await projectsApi.list(orgId!, 1, 100);
      if (response.data.success) {
        setProjects(response.data.data);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch projects",
        variant: "destructive",
      });
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await employeesApi.list(orgId!, 1, 100);
      if (response.data.success) {
        const allEmployees: Employee[] = response.data.data || [];
        const filteredEmployees = user?.id
          ? allEmployees.filter((employee) => employee.userId !== user.id)
          : allEmployees;
        setEmployees(filteredEmployees);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch employees",
        variant: "destructive",
      });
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
      toast({
        title: "Error",
        description: "Failed to fetch categories",
        variant: "destructive",
      });
    }
  };

  const fetchManualPoints = async () => {
    try {
      setLoadingManualPoints(true);
      const response = await manualPointsApi.list(orgId!, 1, 100, {
        search: "",
        type: "STANDARD", // Only fetch STANDARD type, exclude SALES
      });
      if (response.data.success) {
        setManualPoints(response.data.data);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch manual points",
        variant: "destructive",
      });
    } finally {
      setLoadingManualPoints(false);
    }
  };

  const filteredProjects = projects.filter((proj) =>
    proj.name.toLowerCase().includes(projectSearch.toLowerCase()),
  );

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.userId !== user?.id &&
      !selectedEmployees.find((selected) => selected.userId === emp.userId) &&
      ((emp.name?.toLowerCase() || "").includes(employeeSearch.toLowerCase()) ||
        (emp.jobTitle?.toLowerCase() || "").includes(
          employeeSearch.toLowerCase(),
        ) ||
        (emp.firstName?.toLowerCase() || "").includes(
          employeeSearch.toLowerCase(),
        ) ||
        (emp.lastName?.toLowerCase() || "").includes(
          employeeSearch.toLowerCase(),
        ) ||
        (emp.email?.toLowerCase() || "").includes(
          employeeSearch.toLowerCase(),
        )),
  );

  const selectedProject = projects.find((p) => p.id === formData.projectId);
  const selectedManualPoints = manualPoints.find(
    (mp) => mp.id === formData.manualPointsId,
  );

  // Check if employee assignment should be allowed
  const canAssignEmployees =
    isAdmin || selectedManualPoints?.canEmployeeAssign === true;

  const handleAddEmployee = (employee: Employee) => {
    setSelectedEmployees([...selectedEmployees, employee]);
    setEmployeeSearch("");
    setShowEmployeeDropdown(false);
  };

  const handleRemoveEmployee = (employeeUserId: string) => {
    setSelectedEmployees(
      selectedEmployees.filter((emp) => emp.userId !== employeeUserId),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      toast({
        title: "Error",
        description: "Task title is required",
        variant: "destructive",
      });
      return;
    }

    if (!formData.projectId && !formData.departmentId) {
      toast({
        title: "Error",
        description:
          taskType === "project" ? "Select a project" : "Select a department",
        variant: "destructive",
      });
      return;
    }

    if (!isEditMode && !formData.manualPointsId) {
      toast({
        title: "Error",
        description: "Please select story points",
        variant: "destructive",
      });
      return;
    }

    if (formData.startDateTime && formData.dueDateTime) {
      if (new Date(formData.startDateTime) > new Date(formData.dueDateTime)) {
        toast({
          title: "Error",
          description: "Start date and time must be before due date and time",
          variant: "destructive",
        });
        return;
      }
    }

    if (selectedProject?.endDate) {
      const projectEndDate = new Date(selectedProject.endDate);

      if (
        formData.startDateTime &&
        new Date(formData.startDateTime) > projectEndDate
      ) {
        toast({
          title: "Error",
          description:
            "Start date and time cannot be after the selected project's end date and time",
          variant: "destructive",
        });
        return;
      }

      if (
        formData.dueDateTime &&
        new Date(formData.dueDateTime) > projectEndDate
      ) {
        toast({
          title: "Error",
          description:
            "Due date and time cannot be after the selected project's end date and time",
          variant: "destructive",
        });
        return;
      }
    }

    try {
      setSubmitting(true);

      // Convert datetime-local format to ISO datetime format
      const startDateTime = formData.startDateTime
        ? new Date(formData.startDateTime + ":00Z").toISOString()
        : undefined;
      const dueDateTime = formData.dueDateTime
        ? new Date(formData.dueDateTime + ":00Z").toISOString()
        : undefined;

      const submitData = {
        ...formData,
        projectId: formData.projectId || undefined,
        departmentId: formData.departmentId || undefined,
        categoryId: formData.categoryId || undefined,
        manualPointsId: formData.manualPointsId || undefined,
        recurrencePattern: formData.isRecurring
          ? formData.recurrencePattern || undefined
          : undefined,
        isAvailable: formData.isRecurring ? formData.isAvailable : false,
        startDate: startDateTime,
        dueDate: dueDateTime,
      };

      let targetTaskId = taskId;

      if (isEditMode && taskId) {
        await tasksApi.update(orgId!, taskId, submitData);
      } else {
        const response = await tasksApi.create(orgId!, submitData);
        targetTaskId = response.data.data?.id;
      }

      if (targetTaskId) {
        const detailResponse = await tasksApi.get(orgId!, targetTaskId);
        const existingAssignments =
          detailResponse.data?.data?.assignments || [];

        for (const assignment of existingAssignments) {
          if (assignment.userId) {
            await tasksApi.removeUser(orgId!, targetTaskId, assignment.userId);
          }
        }

        for (const employee of selectedEmployees) {
          await tasksApi.assignUser(orgId!, targetTaskId, employee.userId);
        }
      }

      toast({
        title: "Success",
        description: isEditMode
          ? "Task updated successfully"
          : "Task created and assigned successfully",
      });
      navigate(`/dash/projects/${orgId}/hrm/tasks`);
    } catch (error: any) {
      // Handle Zod validation errors
      const errorDetails = error.response?.data?.details;
      let errorMessage = "Failed to create task";

      if (errorDetails && Array.isArray(errorDetails)) {
        // Show first validation error in a user-friendly way
        const firstError = errorDetails[0];
        errorMessage = firstError.message || firstError.field || errorMessage;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">
          {isEditMode ? "Edit Task" : "Create Task"}
        </h1>
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate(`/dash/projects/${orgId}/hrm/tasks`)}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Tasks
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Task Type Toggle */}
        <div className="flex gap-2 items-center">
          <label className="text-sm font-medium">Task Type:</label>
          <button
            type="button"
            onClick={() => {
              setTaskType("project");
              setFormData({
                ...formData,
                projectId: initialProjectId || "",
                departmentId: "",
                isRecurring: false,
                isAvailable: false,
              });
            }}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
              taskType === "project"
                ? "bg-black text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Project
          </button>
          <button
            type="button"
            onClick={() => {
              setTaskType("department");
              setFormData({
                ...formData,
                projectId: "",
                departmentId: "",
                isRecurring: false,
                isAvailable: false,
              });
            }}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
              taskType === "department"
                ? "bg-black text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Department
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Task Title *</label>
          <Input
            type="text"
            value={formData.title}
            onChange={(e) =>
              setFormData({ ...formData, title: e.target.value })
            }
            placeholder="Task title"
            required
          />
        </div>

        {/* Project Selection - Only for Project-based tasks */}
        {taskType === "project" && (
          <div>
            <label className="block text-sm font-medium mb-2">Project *</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50"
              >
                <span className="text-gray-700">
                  {selectedProject ? selectedProject.name : "Select a project"}
                </span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>

              {showProjectDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10 overflow-hidden">
                  <div className="p-2 border-b">
                    <Input
                      type="text"
                      placeholder="Search projects..."
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      className="text-sm"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto divide-y">
                    {filteredProjects.length > 0 ? (
                      filteredProjects.map((proj) => (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              projectId: proj.id,
                            });
                            setShowProjectDropdown(false);
                            setProjectSearch("");
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                        >
                          {proj.name}
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-gray-500">
                        No projects found
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Department Selection - Only for Department-based tasks */}
        {taskType === "department" && (
          <div>
            <label className="block text-sm font-medium mb-2">
              Department *
            </label>
            <select
              className="w-full border rounded-md px-3 py-2"
              value={formData.departmentId}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  departmentId: e.target.value,
                })
              }
              required
            >
              <option value="">Select a departmentk</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-2">Category</label>
          <select
            className="w-full border rounded-md px-3 py-2"
            value={formData.categoryId}
            onChange={(e) =>
              setFormData({
                ...formData,
                categoryId: e.target.value,
              })
            }
          >
            <option value="">No category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Employee Assignment Section - Only if Admin or Story Point has canEmployeeAssign enabled */}
        {canAssignEmployees && (
          <div>
            <label className="block text-sm font-medium mb-2">
              Assign To (Employees)
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowEmployeeDropdown(!showEmployeeDropdown)}
                className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50 min-h-[40px]"
              >
                <span className="text-gray-700">
                  {selectedEmployees.length > 0
                    ? `${selectedEmployees.length} employee(s) selected`
                    : "Select employees to assign"}
                </span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>

              {showEmployeeDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                  <div className="p-2 border-b">
                    <Input
                      type="text"
                      placeholder="Search employees..."
                      value={employeeSearch}
                      onChange={(e) => setEmployeeSearch(e.target.value)}
                      className="text-sm"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {filteredEmployees.length > 0 ? (
                      filteredEmployees.map((emp) => (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => handleAddEmployee(emp)}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                        >
                          <span className="block text-gray-900">
                            {getEmployeeDisplayName(emp)}
                          </span>
                          <span className="block text-xs text-gray-600">
                            {getEmployeeJobTitle(emp)}
                          </span>
                          {emp.email && (
                            <span className="block text-xs text-gray-500">
                              {emp.email}
                            </span>
                          )}
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-gray-500">
                        {employeeSearch
                          ? "No employees found"
                          : "All employees already selected"}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Selected Employees Tags */}
            {selectedEmployees.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {selectedEmployees.map((emp) => (
                  <div
                    key={emp.userId}
                    className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm"
                  >
                    <span>
                      {getEmployeeDisplayName(emp)} ({getEmployeeJobTitle(emp)})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveEmployee(emp.userId)}
                      className="text-blue-800 hover:text-blue-900"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-2">Description</label>
          <textarea
            className="w-full border rounded-md px-3 py-2"
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            placeholder="Task description..."
            rows={4}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Status</label>
            <select
              className="w-full border rounded-md px-3 py-2"
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value })
              }
            >
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DONE">Done</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Priority</label>
            <select
              className="w-full border rounded-md px-3 py-2"
              value={formData.priority}
              onChange={(e) =>
                setFormData({ ...formData, priority: e.target.value })
              }
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
        </div>

        {/* Recurring Task Section - Only for Department-based tasks */}
        {taskType === "department" && (
          <div className="border rounded-md p-4 space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={formData.isRecurring}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    isRecurring: e.target.checked,
                    isAvailable: e.target.checked
                      ? formData.isAvailable
                      : false,
                  })
                }
              />
              Make this a recurring task
            </label>

            {formData.isRecurring && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Recurrence Pattern
                  </label>
                  <select
                    className="w-full border rounded-md px-3 py-2"
                    value={formData.recurrencePattern}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        recurrencePattern: e.target.value,
                      })
                    }
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Custom recurrence is not supported yet.
                  </p>
                </div>

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.isAvailable}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        isAvailable: e.target.checked,
                      })
                    }
                  />
                  Allow users in this department to take this task
                </label>
              </>
            )}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-2">
            Story Points *
          </label>
          <select
            className="w-full border rounded-md px-3 py-2"
            value={formData.manualPointsId}
            onChange={(e) =>
              setFormData({ ...formData, manualPointsId: e.target.value })
            }
            disabled={loadingManualPoints}
            required
          >
            <option value="">
              {loadingManualPoints
                ? "Loading story points..."
                : "Select story points"}
            </option>
            {manualPoints.map((mp) => (
              <option key={mp.id} value={mp.id}>
                {mp.title} ({mp.points} pts)
              </option>
            ))}
          </select>
        </div>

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
              Due Date & Time
            </label>
            <Input
              type="datetime-local"
              value={formData.dueDateTime}
              onChange={(e) =>
                setFormData({ ...formData, dueDateTime: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex gap-4">
          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {isEditMode ? "Update Task" : "Create Task"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(`/dash/projects/${orgId}/hrm/tasks`)}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
