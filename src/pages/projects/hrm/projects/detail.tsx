import { useEffect, useState } from "react";
import { useParams, useNavigate } from "@/pages/projects/hrm/router";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { projectsApi, tasksApi, manualPointsApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { useAuth } from "@/providers/auth-provider";
import {
  Loader2,
  ArrowLeft,
  Edit,
  Trash2,
  Plus,
  X,
  ChevronDown,
} from "lucide-react";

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
    role: string;
    user: {
      userId?: string;
      name: string;
      jobTitle: string;
    };
  }>;
}

interface Task {
  id: string;
  title: string;
  description?: string;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  priority?: string;
  startDate?: string;
  dueDate?: string;
  storyPoints?: number | null;
  assignments?: Array<{
    userId: string;
    user?: {
      userId?: string;
      name: string;
      jobTitle: string;
    };
  }>;
}

interface Employee {
  id: string;
  userId: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

interface ManualPoints {
  id: string;
  title: string;
  description?: string;
  points: number;
}

type ProjectMember = NonNullable<Project["members"]>[number];

export default function ProjectDetailPage() {
  const { orgId, projectId } = useParams<{
    orgId: string;
    projectId: string;
  }>();
  const navigate = useNavigate();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access, user } = useAuth();
  const { toast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [manualPoints, setManualPoints] = useState<ManualPoints[]>([]);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [submittingTask, setSubmittingTask] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState<string>("");
  const [showEmployeeDropdown, setShowEmployeeDropdown] =
    useState<boolean>(false);
  const [selectedEmployees, setSelectedEmployees] = useState<Employee[]>([]);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [assigningTaskId, setAssigningTaskId] = useState<string | null>(null);
  const [manualPointSearch, setManualPointSearch] = useState<string>("");
  const [showManualPointDropdown, setShowManualPointDropdown] =
    useState<boolean>(false);
  // const [assignmentDropdownTaskId, setAssignmentDropdownTaskId] = useState<string | null>(null);
  // const [assignmentSearch, setAssignmentSearch] = useState<string>("");
  const [taskView, setTaskView] = useState<"kanban" | "gantt" | "table">(
    "kanban",
  );
  const [taskFormData, setTaskFormData] = useState({
    title: "",
    description: "",
    status: "TODO",
    priority: "MEDIUM",
    startDate: "",
    dueDate: "",
    manualPointsId: "",
    directValue: "",
    useDirectValue: false,
  });

  // Determine admin status
  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  const isProjectManager =
    !!user?.id &&
    !!project?.members?.some(
      (member) =>
        member.isManager && (member.user?.userId || member.userId) === user.id,
    );

  const canEditProject = isAdmin || isProjectManager;

  useEffect(() => {
    fetchProjectDetails();
    fetchProjectTasks();
  }, [projectId, orgId]);

  useEffect(() => {
    if (showCreateTaskModal) {
      fetchManualPoints();
    }
  }, [showCreateTaskModal]);

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      const response = await projectsApi.get(orgId!, projectId!);
      if (response.data.success) {
        setProject(response.data.data);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to fetch project details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchProjectTasks = async () => {
    try {
      setTasksLoading(true);
      const response = await tasksApi.list(orgId!, 1, 100, {
        projectId: projectId,
      });
      if (response.data.success) {
        let tasksData = response.data.data;

        // If assignments don't have user data, fetch individual tasks to get full data
        const tasksNeedingDetails = tasksData.filter((task: any) =>
          task.assignments?.some((a: any) => !a.user),
        );

        if (tasksNeedingDetails.length > 0 && orgId) {
          try {
            const detailedTasks = await Promise.all(
              tasksNeedingDetails.map((task: Task) =>
                tasksApi.get(orgId, task.id),
              ),
            );

            // Merge detailed data back into tasks
            tasksData = tasksData.map((task: Task) => {
              const detailed = detailedTasks.find(
                (d) => d.data?.data?.id === task.id,
              );
              return detailed?.data?.data || task;
            });
          } catch (err) {
            // If detailed fetch fails, continue with what we have
            console.log("Could not fetch task details, using list data");
          }
        }

        setTasks(tasksData);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to fetch tasks",
        variant: "destructive",
      });
    } finally {
      setTasksLoading(false);
    }
  };

  const fetchManualPoints = async () => {
    try {
      const response = await manualPointsApi.list(orgId!, 1, 100);
      if (response.data.success) {
        setManualPoints(response.data.data);
      }
    } catch (error: any) {
      console.error("Failed to fetch manual points:", error);
    }
  };

  const updateTaskStatus = async (taskId: string, status: Task["status"]) => {
    try {
      // Optimistic update: Update frontend immediately
      setTasks((prevTasks) =>
        prevTasks.map((task) =>
          task.id === taskId ? { ...task, status } : task,
        ),
      );

      // Background update: Update backend
      await tasksApi.updateStatus(orgId!, taskId, status);

      // Fetch fresh data to ensure sync
      await fetchProjectTasks();
    } catch (error: any) {
      // Revert on error
      await fetchProjectTasks();
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to update task",
        variant: "destructive",
      });
    }
  };

  const handleDragStart = (taskId: string) => {
    setDraggedTaskId(taskId);
  };

  const handleDrop = (status: Task["status"]) => {
    if (!draggedTaskId) return;
    updateTaskStatus(draggedTaskId, status);
    setDraggedTaskId(null);
  };

  const handleAssignmentChange = async (task: Task, userId: string) => {
    if (!orgId) return;
    setAssigningTaskId(task.id);

    try {
      const currentAssignments = task.assignments ?? [];

      for (const assignment of currentAssignments) {
        await tasksApi.removeUser(orgId, task.id, assignment.userId);
      }

      if (userId) {
        await tasksApi.assignUser(orgId, task.id, userId);
      }

      fetchProjectTasks();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to update assignment",
        variant: "destructive",
      });
    } finally {
      setAssigningTaskId(null);
    }
  };

  // const fetchEmployees = async () => {
  //     try {
  //         const response = await employeesApi.list(orgId!, 1, 100);
  //         if (response.data.success) {
  //             setEmployees(response.data.data);
  //         }
  //     } catch (error: any) {
  //         toast({
  //             title: "Error",
  //             description: "Failed to fetch employees",
  //             variant: "destructive",
  //         });
  //     }
  // };

  const handleDeleteProject = async () => {
    if (
      !window.confirm(
        "Are you sure you want to delete this project? This action cannot be undone.",
      )
    )
      return;

    try {
      await projectsApi.delete(orgId!, projectId!);
      toast({
        title: "Success",
        description: "Project deleted successfully",
      });
      navigate(`/dash/projects/${orgId}/hrm/projects`);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to delete project",
        variant: "destructive",
      });
    }
  };

  const assignableEmployees: Employee[] =
    project?.members?.map((member) => ({
      id: member.userId,
      userId: member.user?.userId || member.userId,
      name: member.user?.name || "Unknown",
      email: undefined,
    })) || [];

  const filteredEmployees = assignableEmployees.filter((emp) => {
    const alreadySelected = selectedEmployees.some(
      (selected) => selected.userId === emp.userId,
    );

    if (alreadySelected) return false;

    return (emp.name?.toLowerCase() || "").includes(
      employeeSearch.toLowerCase(),
    );
  });

  // const filteredAssignmentEmployees = employees.filter(
  //   (emp) =>
  //     (emp.name?.toLowerCase() || "").includes(assignmentSearch.toLowerCase()) ||
  //     (emp.email?.toLowerCase() || "").includes(
  //       assignmentSearch.toLowerCase(),
  //     ),
  // );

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

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!taskFormData.title.trim()) {
      toast({
        title: "Error",
        description: "Task title is required",
        variant: "destructive",
      });
      return;
    }

    // Validate story points - must have either existing manual points OR direct value, but not both
    if (!taskFormData.useDirectValue && !taskFormData.manualPointsId) {
      toast({
        title: "Error",
        description:
          "Please select existing story points or enter a direct value",
        variant: "destructive",
      });
      return;
    }

    if (taskFormData.useDirectValue && !taskFormData.directValue.trim()) {
      toast({
        title: "Error",
        description: "Please enter a point value",
        variant: "destructive",
      });
      return;
    }

    if (
      taskFormData.useDirectValue &&
      taskFormData.directValue &&
      isNaN(Number(taskFormData.directValue))
    ) {
      toast({
        title: "Error",
        description: "Point value must be a number",
        variant: "destructive",
      });
      return;
    }

    if (taskFormData.startDate && taskFormData.dueDate) {
      if (new Date(taskFormData.startDate) > new Date(taskFormData.dueDate)) {
        toast({
          title: "Error",
          description: "Start date must be before due date",
          variant: "destructive",
        });
        return;
      }
    }

    // Validate task due date doesn't exceed project end date
    if (project?.endDate && taskFormData.dueDate) {
      const taskDueDate = new Date(taskFormData.dueDate);
      const projectEndDate = new Date(project.endDate);
      if (taskDueDate > projectEndDate) {
        toast({
          title: "Error",
          description: `Task due date cannot exceed project end date (${projectEndDate.toLocaleDateString(
            "en-US",
            {
              year: "numeric",
              month: "short",
              day: "numeric",
            },
          )})`,
          variant: "destructive",
        });
        return;
      }
    }

    // Validate task start date doesn't exceed project end date
    if (project?.endDate && taskFormData.startDate) {
      const taskStartDate = new Date(taskFormData.startDate);
      const projectEndDate = new Date(project.endDate);
      if (taskStartDate > projectEndDate) {
        toast({
          title: "Error",
          description: `Task start date cannot exceed project end date (${projectEndDate.toLocaleDateString(
            "en-US",
            {
              year: "numeric",
              month: "short",
              day: "numeric",
            },
          )})`,
          variant: "destructive",
        });
        return;
      }
    }

    try {
      setSubmittingTask(true);

      // Convert dates to ISO datetime format
      const submitData = {
        title: taskFormData.title,
        description: taskFormData.description,
        projectId: projectId,
        status: taskFormData.status,
        priority: taskFormData.priority,
        startDate: taskFormData.startDate
          ? new Date(taskFormData.startDate + "T00:00:00Z").toISOString()
          : undefined,
        dueDate: taskFormData.dueDate
          ? new Date(taskFormData.dueDate + "T23:59:59Z").toISOString()
          : undefined,
        manualPointsId: taskFormData.useDirectValue
          ? undefined
          : taskFormData.manualPointsId,
      };

      const response = await tasksApi.create(orgId!, submitData);
      const createdTaskId = response.data.data?.id;

      // Assign selected employees to the task
      for (const employee of selectedEmployees) {
        await tasksApi.assignUser(orgId!, createdTaskId, employee.userId);
      }

      toast({
        title: "Success",
        description: "Task created and assigned successfully",
      });

      // Reset form and close modal
      setShowCreateTaskModal(false);
      setTaskFormData({
        title: "",
        description: "",
        status: "TODO",
        priority: "MEDIUM",
        startDate: "",
        dueDate: "",
        manualPointsId: "",
        directValue: "",
        useDirectValue: false,
      });
      setSelectedEmployees([]);
      setEmployeeSearch("");
      setManualPointSearch("");

      // Refresh tasks
      fetchProjectTasks();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to create task",
        variant: "destructive",
      });
    } finally {
      setSubmittingTask(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      ACTIVE: "bg-green-100 text-green-800",
      COMPLETED: "bg-blue-100 text-blue-800",
      ARCHIVED: "bg-gray-100 text-gray-800",
    };
    return styles[status as keyof typeof styles] || "bg-gray-100 text-gray-800";
  };

  const getTaskStatusBadge = (status: string) => {
    const styles = {
      TODO: "bg-gray-100 text-gray-800",
      IN_PROGRESS: "bg-yellow-100 text-yellow-800",
      DONE: "bg-green-100 text-green-800",
    };
    return styles[status as keyof typeof styles] || "bg-gray-100 text-gray-800";
  };

  const getKanbanAccent = (status: Task["status"]) => {
    const styles = {
      TODO: "border-l-4 border-gray-300",
      IN_PROGRESS: "border-l-4 border-yellow-400",
      DONE: "border-l-4 border-green-500",
    };
    return styles[status] || "border-l-4 border-gray-300";
  };

  const getMemberDisplayName = (member: ProjectMember) =>
    member.user?.name || member.role || "Member";

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          onClick={() => navigate(`/dash/projects/${orgId}/hrm/projects`)}
          className="text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Projects
        </Button>
        <div className="text-center py-8 text-gray-500">Project not found</div>
      </div>
    );
  }

  const taskStats = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "TODO").length,
    inProgress: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    done: tasks.filter((t) => t.status === "DONE").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b pb-6">
        <Button
          variant="ghost"
          onClick={() => navigate(`/dash/projects/${orgId}/hrm/projects`)}
          className="text-gray-600 hover:text-gray-900 mb-4 pl-0"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Projects
        </Button>
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-bold text-gray-900">
                {project.name}
              </h1>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${getStatusBadge(project.status)}`}
              >
                {project.status}
              </span>
            </div>
            {project.description && (
              <p className="text-gray-600 mt-3 text-base leading-relaxed max-w-2xl">
                {project.description}
              </p>
            )}
          </div>
          {canEditProject && (
            <div className="flex gap-2 flex-shrink-0">
              <Button
                variant="outline"
                onClick={() =>
                  navigate(`/dash/projects/${orgId}/hrm/projects/${projectId}/edit`)
                }
                className="text-gray-700"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
              {isAdmin && (
                <Button variant="destructive" onClick={handleDeleteProject}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Project Info */}
      <div className="bg-white border rounded-lg p-5 shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Start Date */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
              Start
            </p>
            <p className="font-bold text-sm text-gray-900">
              {project.startDate
                ? new Date(project.startDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : "—"}
            </p>
          </div>

          {/* End Date */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
              End
            </p>
            <p className="font-bold text-sm text-gray-900">
              {project.endDate
                ? new Date(project.endDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : "—"}
            </p>
          </div>

          {/* Remaining Days */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
              Remaining
            </p>
            <p
              className={`font-bold text-sm ${
                project.endDate && new Date(project.endDate) < new Date()
                  ? "text-red-600"
                  : project.endDate &&
                      new Date(project.endDate).getTime() -
                        new Date().getTime() <
                        7 * 24 * 60 * 60 * 1000
                    ? "text-orange-600"
                    : "text-green-600"
              }`}
            >
              {project.endDate
                ? (() => {
                    const days = Math.ceil(
                      (new Date(project.endDate).getTime() -
                        new Date().getTime()) /
                        (1000 * 60 * 60 * 24),
                    );
                    return days < 0 ? "Overdue" : `${days}d`;
                  })()
                : "—"}
            </p>
          </div>

          {/* Progress */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
              Progress
            </p>
            <p className="font-bold text-sm text-gray-900">
              {taskStats.total > 0
                ? `${Math.round((taskStats.done / taskStats.total) * 100)}%`
                : "0%"}
            </p>
            <div className="mt-1 w-full bg-gray-200 rounded-full h-1">
              <div
                className={`h-1 rounded-full transition-all duration-300 ${
                  taskStats.total > 0 && taskStats.done / taskStats.total > 0.75
                    ? "bg-green-500"
                    : taskStats.total > 0 &&
                        taskStats.done / taskStats.total > 0.5
                      ? "bg-blue-500"
                      : "bg-orange-500"
                }`}
                style={{
                  width: `${taskStats.total > 0 ? (taskStats.done / taskStats.total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Team Members */}
      <div className="border rounded-lg p-6 bg-white shadow-sm">
        <h2 className="text-2xl font-bold mb-1">Team Members</h2>
        <p className="text-gray-600 text-sm mb-4">
          {project.members?.length || 0} members assigned
        </p>
        {project.members && project.members.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    Job Title
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    Role
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {project.members.map((member) => (
                  <tr
                    key={member.userId}
                    className="hover:bg-blue-50 transition-colors"
                  >
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {member.user.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {member.user.jobTitle}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2 items-center">
                        {member.isManager && (
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded bg-blue-500" />
                            <span className="text-xs font-semibold text-blue-700">
                              Manager
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-3 h-3 rounded ${
                              member.role === "MEMBER"
                                ? "bg-gray-500"
                                : member.role === "LEAD"
                                  ? "bg-purple-500"
                                  : "bg-green-500"
                            }`}
                          />
                          <span className="text-xs font-semibold text-gray-700">
                            {member.role}
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed">
            <p className="text-gray-500 text-base font-medium">
              No team members assigned yet
            </p>
            <p className="text-gray-400 text-sm mt-1">
              Add members to collaborate on this project
            </p>
          </div>
        )}
      </div>

      {/* Task Statistics */}
      <div className="border-t pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">
          <h2 className="text-2xl font-bold">Tasks</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={taskView === "kanban" ? "default" : "outline"}
                onClick={() => setTaskView("kanban")}
              >
                Kanban
              </Button>
              <Button
                type="button"
                size="sm"
                variant={taskView === "gantt" ? "default" : "outline"}
                onClick={() => setTaskView("gantt")}
              >
                Gantt
              </Button>
              <Button
                type="button"
                size="sm"
                variant={taskView === "table" ? "default" : "outline"}
                onClick={() => setTaskView("table")}
              >
                Table
              </Button>
            </div>
            {isAdmin && (
              <Button
                onClick={() => setShowCreateTaskModal(true)}
                className="bg-blue-600 hover:bg-blue-700"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Task
              </Button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div className="border rounded-lg p-4">
            <p className="text-sm text-gray-600">Total Tasks</p>
            <p className="text-2xl font-bold">{taskStats.total}</p>
          </div>
          <div className="border rounded-lg p-4 bg-gray-50">
            <p className="text-sm text-gray-600">To Do</p>
            <p className="text-2xl font-bold text-gray-700">{taskStats.todo}</p>
          </div>
          <div className="border rounded-lg p-4 bg-yellow-50">
            <p className="text-sm text-gray-600">In Progress</p>
            <p className="text-2xl font-bold text-yellow-700">
              {taskStats.inProgress}
            </p>
          </div>
          <div className="border rounded-lg p-4 bg-green-50">
            <p className="text-sm text-gray-600">Completed</p>
            <p className="text-2xl font-bold text-green-700">
              {taskStats.done}
            </p>
          </div>
        </div>

        {taskView === "kanban" && (
          <div className="border rounded-lg p-4 bg-white mb-6">
            <h3 className="text-lg font-semibold mb-4">Kanban</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(
                [
                  { key: "TODO", label: "To Do" },
                  { key: "IN_PROGRESS", label: "In Progress" },
                  { key: "DONE", label: "Done" },
                ] as const
              ).map((column) => {
                const columnTasks = tasks.filter(
                  (t) => t.status === column.key,
                );
                return (
                  <div
                    key={column.key}
                    className="border rounded-lg p-3 bg-gradient-to-b from-gray-50 to-white"
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => handleDrop(column.key)}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold">{column.label}</h4>
                      <span className="text-xs text-gray-500">
                        {columnTasks.length}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {columnTasks.length > 0 ? (
                        columnTasks.map((task) => (
                          <div
                            key={task.id}
                            className={`bg-white rounded-lg p-3 border border-gray-200 shadow-sm transition-shadow hover:shadow-md ${getKanbanAccent(task.status)}`}
                            draggable
                            onDragStart={() => handleDragStart(task.id)}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-medium text-sm text-gray-900">
                                {task.title}
                              </p>
                              <div className="flex items-center gap-2">
                                {task.storyPoints !== undefined &&
                                  task.storyPoints !== null && (
                                    <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                                      {task.storyPoints} SP
                                    </span>
                                  )}
                                {task.priority && (
                                  <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-700">
                                    {task.priority}
                                  </span>
                                )}
                              </div>
                            </div>
                            {task.assignments &&
                              task.assignments.length > 0 && (
                                <p className="text-xs font-semibold text-gray-700 mt-2">
                                  Assigned:{" "}
                                  {task.assignments
                                    .map(
                                      (assignment) =>
                                        assignment.user?.name || "Unknown",
                                    )
                                    .join(", ")}
                                </p>
                              )}
                            {task.dueDate && (
                              <p className="text-xs text-gray-500 mt-1">
                                Due:{" "}
                                {new Date(task.dueDate).toLocaleDateString(
                                  "en-US",
                                  {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                  },
                                )}
                              </p>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="text-sm text-gray-500">No tasks</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {taskView === "gantt" && (
          <div className="border rounded-lg p-4 bg-white mb-6">
            <h3 className="text-lg font-semibold mb-4">Gantt Chart</h3>
            {tasks.length > 0 && project?.startDate && project?.endDate ? (
              <div className="space-y-4">
                {/* Project Timeline Header */}
                <div className="flex items-center gap-3 pb-2 border-b">
                  <div className="w-48 text-xs font-semibold text-gray-600">
                    Task Name
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-semibold text-gray-600">
                      {new Date(project.startDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      -{" "}
                      {new Date(project.endDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </div>
                  </div>
                </div>

                {/* Tasks */}
                {tasks.map((task) => {
                  const projectStart = new Date(project.startDate!);
                  const projectEnd = new Date(project.endDate!);
                  const projectDays =
                    Math.ceil(
                      (projectEnd.getTime() - projectStart.getTime()) /
                        (1000 * 60 * 60 * 24),
                    ) + 1;

                  const taskStart = task.startDate
                    ? new Date(task.startDate)
                    : task.dueDate
                      ? new Date(task.dueDate)
                      : null;
                  const taskEnd = task.dueDate
                    ? new Date(task.dueDate)
                    : taskStart;

                  if (!taskStart || !taskEnd) {
                    return (
                      <div key={task.id} className="flex items-center gap-3">
                        <div className="w-48 text-sm font-medium truncate">
                          {task.title}
                        </div>
                        <div className="text-xs text-gray-500">No dates</div>
                      </div>
                    );
                  }

                  // Clamp task dates to project timeline
                  const effectiveStart = new Date(
                    Math.max(taskStart.getTime(), projectStart.getTime()),
                  );
                  const effectiveEnd = new Date(
                    Math.min(taskEnd.getTime(), projectEnd.getTime()),
                  );

                  // Calculate offset from project start to task start
                  const daysFromProjectStart = Math.floor(
                    (effectiveStart.getTime() - projectStart.getTime()) /
                      (1000 * 60 * 60 * 24),
                  );

                  // Calculate effective task duration within project timeline
                  const displayDays = Math.max(
                    1,
                    Math.ceil(
                      (effectiveEnd.getTime() - effectiveStart.getTime()) /
                        (1000 * 60 * 60 * 24),
                    ) + 1,
                  );

                  // Calculate percentages
                  const offsetPercent =
                    (daysFromProjectStart / projectDays) * 100;
                  const widthPercent = (displayDays / projectDays) * 100;

                  const statusColor =
                    {
                      TODO: "bg-gray-400",
                      IN_PROGRESS: "bg-blue-500",
                      DONE: "bg-green-500",
                    }[task.status] || "bg-blue-500";

                  return (
                    <div key={task.id} className="flex items-center gap-3">
                      <div
                        className="w-48 text-sm font-medium truncate"
                        title={task.title}
                      >
                        {task.title}
                      </div>
                      <div className="flex-1">
                        <div className="h-5 bg-gray-100 rounded border border-gray-200 relative overflow-hidden">
                          <div
                            className={`h-5 rounded transition-all ${statusColor}`}
                            style={{
                              marginLeft: `${offsetPercent}%`,
                              width: `${Math.max(2, widthPercent)}%`,
                            }}
                            title={`${taskStart.toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })} - ${taskEnd.toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}`}
                          />
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {taskStart.toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          -{" "}
                          {taskEnd.toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : !tasks.length ? (
              <div className="text-sm text-gray-500">No tasks to display</div>
            ) : (
              <div className="text-sm text-gray-500">
                Project dates required for Gantt chart
              </div>
            )}
          </div>
        )}

        {taskView === "table" && (
          <>
            {tasksLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : tasks.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left font-semibold">
                        Title
                      </th>
                      <th className="px-6 py-3 text-left font-semibold">
                        Story Points
                      </th>
                      <th className="px-6 py-3 text-left font-semibold">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left font-semibold">
                        Priority
                      </th>
                      <th className="px-6 py-3 text-left font-semibold">
                        Assigned To
                      </th>
                      <th className="px-6 py-3 text-left font-semibold">
                        Due Date
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((task) => (
                      <tr key={task.id} className="border-b hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <p className="font-medium">{task.title}</p>
                          {task.description && (
                            <p className="text-sm text-gray-600 truncate">
                              {task.description}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          {task.storyPoints !== undefined &&
                          task.storyPoints !== null
                            ? task.storyPoints
                            : "-"}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${getTaskStatusBadge(task.status)}`}
                          >
                            {task.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          {task.priority || "-"}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          {canEditProject &&
                          project.members &&
                          project.members.length > 0 ? (
                            <select
                              className="border rounded-md px-2 py-1 text-sm bg-white hover:bg-gray-50 cursor-pointer"
                              value={task.assignments?.[0]?.userId || ""}
                              onChange={(event) =>
                                handleAssignmentChange(task, event.target.value)
                              }
                              disabled={assigningTaskId === task.id}
                            >
                              <option value="">
                                {task.assignments && task.assignments.length > 0
                                  ? task.assignments[0].user?.name || "Unknown"
                                  : "Unassigned"}
                              </option>
                              {project.members.map((member) => (
                                <option
                                  key={member.userId}
                                  value={member.userId}
                                >
                                  {getMemberDisplayName(member)}
                                  {member.isManager ? " (Manager)" : ""}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-gray-700">
                              {task.assignments && task.assignments.length > 0
                                ? task.assignments[0].user?.name || "Unknown"
                                : "Unassigned"}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          {task.dueDate
                            ? new Date(task.dueDate).toLocaleDateString(
                                "en-US",
                                {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                },
                              )
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="border border-dashed rounded-lg p-8 text-center">
                <p className="text-gray-500 mb-4">
                  No tasks assigned to this project yet
                </p>
                {isAdmin && (
                  <Button
                    onClick={() => setShowCreateTaskModal(true)}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Task
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </div>
      {/* Create Task Modal */}
      {showCreateTaskModal &&
        createPortal(
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white">
                <h2 className="text-xl font-bold">Create Task</h2>
                <button
                  onClick={() => setShowCreateTaskModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateTask} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Task Title *
                  </label>
                  <Input
                    type="text"
                    value={taskFormData.title}
                    onChange={(e) =>
                      setTaskFormData({
                        ...taskFormData,
                        title: e.target.value,
                      })
                    }
                    placeholder="Task title"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Assign To (Employees)
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setShowEmployeeDropdown(!showEmployeeDropdown)
                      }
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
                            className="text-sm text-gray-900"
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
                                className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm text-gray-900"
                              >
                                {emp.name}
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
                          key={emp.id}
                          className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm"
                        >
                          <span>{emp.name}</span>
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

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    className="w-full border rounded-md px-3 py-2"
                    value={taskFormData.description}
                    onChange={(e) =>
                      setTaskFormData({
                        ...taskFormData,
                        description: e.target.value,
                      })
                    }
                    placeholder="Task description..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Status
                    </label>
                    <select
                      className="w-full border rounded-md px-3 py-2"
                      value={taskFormData.status}
                      onChange={(e) =>
                        setTaskFormData({
                          ...taskFormData,
                          status: e.target.value,
                        })
                      }
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="DONE">Done</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Priority
                    </label>
                    <select
                      className="w-full border rounded-md px-3 py-2"
                      value={taskFormData.priority}
                      onChange={(e) =>
                        setTaskFormData({
                          ...taskFormData,
                          priority: e.target.value,
                        })
                      }
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-3 text-gray-900">
                    Story Points <span className="text-red-500">*</span>
                  </label>

                  {/* Mode Selection */}
                  <div className="flex gap-4 mb-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-lg">
                    <label className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition">
                      <input
                        type="radio"
                        name="pointsMode"
                        checked={!taskFormData.useDirectValue}
                        onChange={() =>
                          setTaskFormData({
                            ...taskFormData,
                            useDirectValue: false,
                            directValue: "",
                          })
                        }
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span className="text-sm font-medium text-gray-700">
                        Select Predefined
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition">
                      <input
                        type="radio"
                        name="pointsMode"
                        checked={taskFormData.useDirectValue}
                        onChange={() =>
                          setTaskFormData({
                            ...taskFormData,
                            useDirectValue: true,
                            manualPointsId: "",
                          })
                        }
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span className="text-sm font-medium text-gray-700">
                        Enter Custom Value
                      </span>
                    </label>
                  </div>

                  {/* Existing Manual Points Dropdown */}
                  {!taskFormData.useDirectValue && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setShowManualPointDropdown(!showManualPointDropdown)
                        }
                        className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 text-sm text-left flex items-center justify-between bg-white hover:border-blue-400 hover:bg-blue-50 transition focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:ring-opacity-20"
                      >
                        <span className="text-gray-900 font-medium">
                          {manualPoints.find(
                            (mp) => mp.id === taskFormData.manualPointsId,
                          )
                            ? (() => {
                                const selected = manualPoints.find(
                                  (mp) => mp.id === taskFormData.manualPointsId,
                                );
                                return (
                                  <div className="flex items-center gap-2">
                                    <span>{selected?.title}</span>
                                    <span className="bg-blue-600 text-white px-2.5 py-0.5 rounded-full text-xs font-semibold">
                                      {selected?.points} pts
                                    </span>
                                  </div>
                                );
                              })()
                            : "Select story points..."}
                        </span>
                        <ChevronDown
                          className={`w-5 h-5 text-gray-500 transition ${showManualPointDropdown ? "rotate-180" : ""}`}
                        />
                      </button>

                      {showManualPointDropdown && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-white border-2 border-gray-200 rounded-lg shadow-xl z-10 overflow-hidden">
                          <div className="p-3 border-b border-gray-100 bg-gray-50">
                            <Input
                              type="text"
                              placeholder="Search by title..."
                              value={manualPointSearch}
                              onChange={(e) =>
                                setManualPointSearch(e.target.value)
                              }
                              className="text-sm"
                              autoFocus
                            />
                          </div>
                          <div className="max-h-56 overflow-y-auto">
                            {manualPoints.filter((mp) =>
                              mp.title
                                .toLowerCase()
                                .includes(manualPointSearch.toLowerCase()),
                            ).length > 0 ? (
                              manualPoints
                                .filter((mp) =>
                                  mp.title
                                    .toLowerCase()
                                    .includes(manualPointSearch.toLowerCase()),
                                )
                                .map((mp) => (
                                  <button
                                    key={mp.id}
                                    type="button"
                                    onClick={() => {
                                      setTaskFormData({
                                        ...taskFormData,
                                        manualPointsId: mp.id,
                                      });
                                      setShowManualPointDropdown(false);
                                      setManualPointSearch("");
                                    }}
                                    className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b border-gray-100 last:border-b-0 transition flex items-center justify-between group"
                                  >
                                    <div>
                                      <div className="font-semibold text-gray-900 group-hover:text-blue-600">
                                        {mp.title}
                                      </div>
                                      {mp.description && (
                                        <div className="text-xs text-gray-500 mt-1">
                                          {mp.description}
                                        </div>
                                      )}
                                    </div>
                                    <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap ml-2">
                                      {mp.points}
                                    </span>
                                  </button>
                                ))
                            ) : (
                              <div className="px-4 py-6 text-center text-sm text-gray-500">
                                <p className="font-medium">No matches found</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Direct Value Input */}
                  {taskFormData.useDirectValue && (
                    <div>
                      <Input
                        type="number"
                        min="0"
                        value={taskFormData.directValue}
                        onChange={(e) =>
                          setTaskFormData({
                            ...taskFormData,
                            directValue: e.target.value,
                          })
                        }
                        placeholder="Enter point value (e.g., 5, 13, 21)..."
                        className="border-2 border-gray-200 rounded-lg"
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        💡 Common values: 1, 2, 3, 5, 8, 13, 21 (Fibonacci)
                      </p>
                    </div>
                  )}

                  {manualPoints.length === 0 &&
                    !taskFormData.useDirectValue && (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <p className="text-sm text-amber-800 font-medium">
                          📝 No predefined story points available
                        </p>
                        <p className="text-xs text-amber-700 mt-1">
                          Create story points in Settings → Story Points, or use
                          the custom value option above.
                        </p>
                      </div>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Start Date
                    </label>
                    <Input
                      type="date"
                      value={taskFormData.startDate}
                      max={
                        project?.endDate
                          ? project.endDate.split("T")[0]
                          : undefined
                      }
                      onChange={(e) =>
                        setTaskFormData({
                          ...taskFormData,
                          startDate: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Due Date
                    </label>
                    <Input
                      type="date"
                      value={taskFormData.dueDate}
                      max={
                        project?.endDate
                          ? project.endDate.split("T")[0]
                          : undefined
                      }
                      onChange={(e) =>
                        setTaskFormData({
                          ...taskFormData,
                          dueDate: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-6 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateTaskModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={submittingTask}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {submittingTask && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Create Task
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


