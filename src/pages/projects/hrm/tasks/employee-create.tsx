import { useParams, useNavigate } from "@/pages/projects/hrm/router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { tasksApi, manualPointsApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft } from "lucide-react";

interface ManualPoints {
  id: string;
  title: string;
  points: number;
  description?: string;
  canEmployeeAssign?: boolean;
}

export default function EmployeeCreateTaskPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [submitting, setSubmitting] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [manualPoints, setManualPoints] = useState<ManualPoints[]>([]);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    manualPointsId: "",
    priority: "MEDIUM",
    startDateTime: "",
    dueDateTime: "",
  });

  // Fetch assignable manual points
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadingData(true);

        // Fetch assignable manual points
        const pointsResponse = await manualPointsApi.listAssignable(
          orgId!,
          1,
          100,
        );
        if (pointsResponse.data.success) {
          setManualPoints(pointsResponse.data.data);
        }
      } catch (error: any) {
        toast({
          title: "Error",
          description:
            error.response?.data?.message || "Failed to fetch story points",
          variant: "destructive",
        });
      } finally {
        setLoadingData(false);
      }
    };

    fetchData();
  }, [orgId]);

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

    if (!formData.manualPointsId) {
      toast({
        title: "Error",
        description: "Please select a story point type",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);

      const payload: any = {
        title: formData.title,
        description: formData.description || undefined,
        manualPointsId: formData.manualPointsId,
        priority: formData.priority,
        isRecurring: false,
        isAvailable: false,
      };

      if (formData.startDateTime) {
        payload.startDate = new Date(formData.startDateTime).toISOString();
      }

      if (formData.dueDateTime) {
        payload.dueDate = new Date(formData.dueDateTime).toISOString();
      }

      const response = await tasksApi.createEmployee(orgId!, payload);

      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to create task");
      }

      toast({
        title: "Success",
        description: "Task created successfully",
      });

      navigate(`/dash/projects/${orgId}/hrm/tasks`);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          error.message ||
          "Failed to create task",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  const selectedManualPoints = manualPoints.find(
    (mp) => mp.id === formData.manualPointsId,
  );

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center gap-2">
        <button
          onClick={() => navigate(`/dash/projects/${orgId}/hrm/tasks`)}
          className="p-2 hover:bg-gray-100 rounded"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-3xl font-bold">Create Task</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Task Title */}
        <div>
          <label className="block text-sm font-medium mb-1">Task Title *</label>
          <Input
            value={formData.title}
            onChange={(e) =>
              setFormData({ ...formData, title: e.target.value })
            }
            placeholder="Enter task title"
            required
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            placeholder="Enter task description"
            rows={4}
            className="w-full border rounded px-3 py-2 text-sm"
          />
        </div>

        {/* Story Points */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Story Points *
          </label>
          <select
            value={formData.manualPointsId}
            onChange={(e) =>
              setFormData({ ...formData, manualPointsId: e.target.value })
            }
            className="w-full border rounded px-3 py-2 text-sm"
            required
          >
            <option value="">Select story points</option>
            {manualPoints.map((mp) => (
              <option key={mp.id} value={mp.id}>
                {mp.title} ({mp.points} points)
              </option>
            ))}
          </select>
          {selectedManualPoints?.description && (
            <p className="text-xs text-gray-600 mt-1">
              {selectedManualPoints.description}
            </p>
          )}
        </div>

        {/* Priority */}
        <div>
          <label className="block text-sm font-medium mb-1">Priority</label>
          <select
            value={formData.priority}
            onChange={(e) =>
              setFormData({ ...formData, priority: e.target.value })
            }
            className="w-full border rounded px-3 py-2 text-sm"
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>

        {/* Start Date */}
        <div>
          <label className="block text-sm font-medium mb-1">Start Date</label>
          <input
            type="datetime-local"
            value={formData.startDateTime}
            onChange={(e) =>
              setFormData({ ...formData, startDateTime: e.target.value })
            }
            className="w-full border rounded px-3 py-2 text-sm"
          />
        </div>

        {/* Due Date */}
        <div>
          <label className="block text-sm font-medium mb-1">Due Date</label>
          <input
            type="datetime-local"
            value={formData.dueDateTime}
            onChange={(e) =>
              setFormData({ ...formData, dueDateTime: e.target.value })
            }
            className="w-full border rounded px-3 py-2 text-sm"
          />
        </div>

        {/* Submit Buttons */}
        <div className="flex gap-3 pt-4">
          <Button type="submit" disabled={submitting} className="flex-1">
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating Task...
              </>
            ) : (
              "Create Task"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(`/dash/projects/${orgId}/hrm/tasks`)}
            disabled={submitting}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}


