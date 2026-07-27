import { useParams } from "@/pages/projects/hrm/router";
import { useState, useEffect } from "react";
import { tasksApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, CheckCircle2, AlertCircle, Briefcase } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Task {
  id: string;
  title: string;
  description?: string;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  isRecurring?: boolean;
  recurrencePattern?: string;
  storyPoints?: number;
  dueDate?: string;
  isAvailable?: boolean;
  departmentId?: string;
}

interface PaginationData {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export default function DepartmentTasksPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { toast } = useToast();

  // State
  const [activeTab, setActiveTab] = useState<"available" | "assigned">(
    "available",
  );
  const [availableTasks, setAvailableTasks] = useState<Task[]>([]);
  const [assignedTasks, setAssignedTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickingUp, setPickingUp] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });

  // Load data on mount
  useEffect(() => {
    loadTasksData();
  }, [orgId, activeTab]);

  const loadTasksData = async () => {
    try {
      setLoading(true);

      if (activeTab === "available") {
        // Get available department tasks
        const response = await tasksApi.list(
          orgId!,
          pagination.page,
          pagination.limit,
          {
            isAvailable: true,
            isRecurring: true,
          },
        );

        if (response.data.success) {
          setAvailableTasks(response.data.data || []);
          setPagination(response.data.pagination || pagination);
        }
      } else {
        // Get user's assigned department tasks
        const response = await tasksApi.list(
          orgId!,
          pagination.page,
          pagination.limit,
          {
            assignedTo: "me", // This would need to be handled by the API
          },
        );

        if (response.data.success) {
          setAssignedTasks(response.data.data || []);
          setPagination(response.data.pagination || pagination);
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load tasks",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePickUpTask = async (taskId: string) => {
    try {
      setPickingUp(taskId);

      // Call API to pick up task
      const response = await tasksApi.pickUpTask(orgId!, taskId);

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Task picked up successfully",
        });

        // Reload available tasks
        setAvailableTasks(availableTasks.filter((t) => t.id !== taskId));

        // Reload assigned tasks
        await loadTasksData();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.response?.data?.message || "Failed to pick up task",
        variant: "destructive",
      });
    } finally {
      setPickingUp(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "TODO":
        return "bg-gray-100 text-gray-800";
      case "IN_PROGRESS":
        return "bg-blue-100 text-blue-800";
      case "DONE":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const TaskCard = ({
    task,
    showPickup,
  }: {
    task: Task;
    showPickup?: boolean;
  }) => (
    <Card className="p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-lg">{task.title}</h3>
          <p className="text-sm text-gray-600 mt-1">{task.description}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-4">
        <Badge variant="outline" className={`${getStatusColor(task.status)}`}>
          {task.status}
        </Badge>
        {task.isRecurring && (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Briefcase className="w-3 h-3" />
            Recurring ({task.recurrencePattern})
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
        {task.storyPoints && (
          <div>
            <p className="text-gray-600">Story Points</p>
            <p className="font-semibold">{task.storyPoints}</p>
          </div>
        )}
        {task.dueDate && (
          <div>
            <p className="text-gray-600">Due Date</p>
            <p className="font-semibold">
              {new Date(task.dueDate).toLocaleDateString()}
            </p>
          </div>
        )}
      </div>

      {showPickup && (
        <Button
          onClick={() => handlePickUpTask(task.id)}
          disabled={pickingUp === task.id}
          className="w-full"
        >
          {pickingUp === task.id ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : null}
          Pick Up Task
        </Button>
      )}
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Department Tasks</h1>
        <p className="text-gray-600 mt-1">Manage recurring department tasks</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        <Button
          variant={activeTab === "available" ? "default" : "ghost"}
          onClick={() => setActiveTab("available")}
          className="rounded-b-none"
        >
          <AlertCircle className="w-4 h-4 mr-2" />
          Available Tasks
        </Button>
        <Button
          variant={activeTab === "assigned" ? "default" : "ghost"}
          onClick={() => setActiveTab("assigned")}
          className="rounded-b-none"
        >
          <CheckCircle2 className="w-4 h-4 mr-2" />
          My Tasks
        </Button>
      </div>

      {/* Available Tasks */}
      {activeTab === "available" && (
        <div>
          {availableTasks.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {availableTasks.map((task) => (
                  <TaskCard key={task.id} task={task} showPickup={true} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  {Array.from({ length: pagination.pages }).map((_, idx) => (
                    <Button
                      key={idx + 1}
                      variant={
                        pagination.page === idx + 1 ? "default" : "outline"
                      }
                      onClick={() =>
                        setPagination({ ...pagination, page: idx + 1 })
                      }
                      size="sm"
                    >
                      {idx + 1}
                    </Button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <Card className="p-12 text-center">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                No available tasks in your department
              </p>
            </Card>
          )}
        </div>
      )}

      {/* Assigned Tasks */}
      {activeTab === "assigned" && (
        <div>
          {assignedTasks.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {assignedTasks.map((task) => (
                  <TaskCard key={task.id} task={task} showPickup={false} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  {Array.from({ length: pagination.pages }).map((_, idx) => (
                    <Button
                      key={idx + 1}
                      variant={
                        pagination.page === idx + 1 ? "default" : "outline"
                      }
                      onClick={() =>
                        setPagination({ ...pagination, page: idx + 1 })
                      }
                      size="sm"
                    >
                      {idx + 1}
                    </Button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <Card className="p-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No assigned tasks yet</p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}


