import { useEffect, useState } from "react";
import { useNavigate, useParams } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { tasksApi, categoriesApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { Loader2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Category {
  id: string;
  name: string;
  description?: string;
}

interface Task {
  id: string;
  title: string;
  description?: string;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  priority?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  dueDate?: string;
  projectId: string;
  departmentId?: string;
  categoryId?: string;
  category?: { id: string; name: string };
  department?: { id: string; name: string };
  isRecurring?: boolean;
  recurrencePattern?: string;
  isAvailable?: boolean;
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

export default function TasksPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { access } = useAuth();
  const { isAdmin: isOwner } = useHrmAccess();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(10);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [taskTypeFilter, setTaskTypeFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [categories, setCategories] = useState<Category[]>([]);
  const { toast } = useToast();

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  useEffect(() => {
    fetchTasks();
    fetchCategories();
  }, [page, statusFilter, priorityFilter, categoryFilter]);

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

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const filters: any = {};
      if (statusFilter) filters.status = statusFilter;
      if (priorityFilter) filters.priority = priorityFilter;
      if (categoryFilter) filters.categoryId = categoryFilter;

      const response = await tasksApi.list(orgId!, page, limit, filters);
      if (response.data.success) {
        setTasks(response.data.data);
        setTotal(response.data.pagination.total);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to fetch tasks",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    const previousTasks = tasks;

    // Optimistic status update in task list.
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? { ...task, status: newStatus as Task["status"] }
          : task,
      ),
    );

    try {
      await tasksApi.updateStatus(orgId!, taskId, newStatus);
      toast({
        title: "Success",
        description: "Task status updated",
      });
    } catch (error: any) {
      // Rollback on failure
      setTasks(previousTasks);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to update task",
        variant: "destructive",
      });
    }
  };

  const totalPages = Math.ceil(total / limit);
  const getStatusBadge = (status: string) => {
    const styles = {
      TODO: "bg-gray-100 text-gray-800",
      IN_PROGRESS: "bg-blue-100 text-blue-800",
      DONE: "bg-green-100 text-green-800",
    };
    return styles[status as keyof typeof styles] || "bg-gray-100 text-gray-800";
  };

  const getPriorityBadge = (priority?: string) => {
    const styles = {
      LOW: "bg-blue-100 text-blue-800",
      MEDIUM: "bg-yellow-100 text-yellow-800",
      HIGH: "bg-orange-100 text-orange-800",
      CRITICAL: "bg-red-100 text-red-800",
    };
    return (
      styles[priority as keyof typeof styles] || "bg-gray-100 text-gray-800"
    );
  };

  const filteredTasks = tasks.filter((task) => {
    if (taskTypeFilter === "DEPARTMENT") return !!task.departmentId;
    if (taskTypeFilter === "PROJECT") return !!task.projectId;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Tasks</h1>
        <div className="flex gap-2">
          {isAdmin && (
            <Button onClick={() => navigate(`/dash/projects/${orgId}/hrm/tasks/create`)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Task
            </Button>
          )}
          {!isAdmin && (
            <Button
              onClick={() =>
                navigate(`/dash/projects/${orgId}/hrm/tasks/employee-create`)
              }
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Department Task
            </Button>
          )}
        </div>
      </div>
      <>
        <div className="flex gap-2">
          <select
            className="border rounded-md px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="DONE">Done</option>
          </select>

          <select
            className="border rounded-md px-3 py-2 text-sm"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>

          <select
            className="border rounded-md px-3 py-2 text-sm"
            value={taskTypeFilter}
            onChange={(e) => setTaskTypeFilter(e.target.value)}
          >
            <option value="ALL">All Types</option>
            <option value="DEPARTMENT">Department Tasks</option>
            <option value="PROJECT">Project Tasks</option>
          </select>

          <select
            className="border rounded-md px-3 py-2 text-sm"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto border rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Title</th>
                  <th className="px-4 py-3 text-left font-semibold">Type</th>
                  <th className="px-4 py-3 text-left font-semibold">
                    Category
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    Story Points
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-left font-semibold">
                    Priority
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    Assigned To
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    Due Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => (
                  <tr key={task.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <div>
                        <p className="font-medium">{task.title}</p>
                        {task.description && (
                          <p className="text-gray-500 text-xs">
                            {task.description.substring(0, 50)}...
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm">
                      <div className="flex gap-1 flex-wrap">
                        {task.isRecurring && (
                          <Badge variant="secondary">Recurring</Badge>
                        )}
                        {task.departmentId && (
                          <Badge variant="outline">Department</Badge>
                        )}
                        {task.projectId && (
                          <Badge variant="outline">Project</Badge>
                        )}
                        {task.category && (
                          <Badge variant="secondary">
                            {task.category.name}
                          </Badge>
                        )}
                        {!task.isRecurring &&
                          !task.departmentId &&
                          !task.projectId &&
                          !task.category && <span>-</span>}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm">
                      {task.category ? (
                        <span className="text-gray-700">
                          {task.category.name}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-sm">
                      {task.storyPoints !== undefined &&
                      task.storyPoints !== null
                        ? task.storyPoints
                        : "-"}
                    </td>
                    <td className="px-4 py-4">
                      <select
                        className={`px-2 py-1 rounded text-xs font-medium border-0 ${getStatusBadge(task.status)}`}
                        value={task.status}
                        onChange={(e) =>
                          handleStatusChange(task.id, e.target.value)
                        }
                      >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="DONE">Done</option>
                      </select>
                    </td>
                    <td className="px-4 py-4">
                      {task.priority && (
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${getPriorityBadge(task.priority)}`}
                        >
                          {task.priority}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-sm">
                      {task.assignments && task.assignments.length > 0
                        ? task.assignments
                            .map(
                              (assignment) =>
                                assignment.user?.name || "Unknown",
                            )
                            .join(", ")
                        : "-"}
                    </td>
                    <td className="px-4 py-4">
                      {task.dueDate
                        ? new Date(task.dueDate).toLocaleDateString()
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredTasks.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No tasks found
              </div>
            )}
          </div>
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
      </>
    </div>
  );
}


