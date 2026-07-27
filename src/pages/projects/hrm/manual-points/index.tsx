import { useParams } from "@/pages/projects/hrm/router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { manualPointsApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface SalesThreshold {
  min: number;
  points: number;
}

interface ManualPoints {
  id: string;
  title: string;
  type: "STANDARD" | "SALES";
  points?: number;
  salesThresholds?: SalesThreshold[];
  description?: string;
  canEmployeeAssign?: boolean;
  createdAt: string;
}

export default function ManualPointsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [manualPoints, setManualPoints] = useState<ManualPoints[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pointType, setPointType] = useState<"STANDARD" | "SALES">("STANDARD");
  const [formData, setFormData] = useState({
    title: "",
    points: "",
    description: "",
    salesThresholds: [] as SalesThreshold[],
    salesMin: "",
    salesPoints: "",
    canEmployeeAssign: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadManualPoints();
  }, [page, search]);

  const loadManualPoints = async () => {
    try {
      setLoading(true);
      const response = await manualPointsApi.list(orgId!, page, 10, { search });
      setManualPoints(response.data.data);
      setTotal(response.data.pagination.total);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load manual points",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      toast({
        title: "Error",
        description: "Title is required",
        variant: "destructive",
      });
      return;
    }

    if (pointType === "STANDARD" && !formData.points) {
      toast({
        title: "Error",
        description: "Points value is required for STANDARD type",
        variant: "destructive",
      });
      return;
    }

    if (pointType === "SALES") {
      if (!formData.salesMin || !formData.salesPoints) {
        toast({
          title: "Error",
          description:
            "Please fill in all sales threshold fields (Threshold, Points)",
          variant: "destructive",
        });
        return;
      }
    }

    try {
      setSubmitting(true);
      const data: any = {
        type: pointType,
        title: formData.title,
        description: formData.description || undefined,
        canEmployeeAssign: formData.canEmployeeAssign,
      };

      if (pointType === "STANDARD") {
        data.points = parseInt(formData.points);
      } else {
        data.salesThresholds = [
          {
            min: Number(formData.salesMin),
            points: Number(formData.salesPoints),
          },
        ];
      }

      if (editingId) {
        await manualPointsApi.update(orgId!, editingId, data);
        toast({
          title: "Success",
          description: "Manual points updated successfully",
        });
      } else {
        await manualPointsApi.create(orgId!, data);
        toast({
          title: "Success",
          description: "Manual points created successfully",
        });
      }
      setIsOpen(false);
      resetForm();
      loadManualPoints();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Operation failed",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this manual points entry?"))
      return;
    try {
      await manualPointsApi.delete(orgId!, id);
      toast({
        title: "Success",
        description: "Manual points deleted successfully",
      });
      loadManualPoints();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (point: ManualPoints) => {
    setEditingId(point.id);
    setPointType(point.type);

    const newFormData: any = {
      title: point.title,
      points: point.points?.toString() || "",
      description: point.description || "",
      salesThresholds: point.salesThresholds || [],
      salesMin: "",
      salesPoints: "",
      canEmployeeAssign: point.canEmployeeAssign || false,
    };

    // If SALES type, populate the sales fields from the first threshold
    if (
      point.type === "SALES" &&
      point.salesThresholds &&
      point.salesThresholds.length > 0
    ) {
      const threshold = point.salesThresholds[0];
      newFormData.salesMin = threshold.min.toString();
      newFormData.salesPoints = threshold.points.toString();
    }

    setFormData(newFormData);
    setIsOpen(true);
  };

  const resetForm = () => {
    setPointType("STANDARD");
    setFormData({
      title: "",
      points: "",
      description: "",
      salesThresholds: [],
      salesMin: "",
      salesPoints: "",
      canEmployeeAssign: false,
    });
    setEditingId(null);
  };

  const closeDialog = () => {
    setIsOpen(false);
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Story Points</h1>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="mr-2 h-4 w-4" /> Add Points
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Edit Story Points" : "Create Story Points"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Title <span className="text-red-500">*</span>
                </label>
                <Input
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="e.g., Simple Bug Fix, Sales Target"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Type <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      value="STANDARD"
                      checked={pointType === "STANDARD"}
                      onChange={(e) =>
                        setPointType(e.target.value as "STANDARD")
                      }
                    />
                    <span>Standard (Fixed Points)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      value="SALES"
                      checked={pointType === "SALES"}
                      onChange={(e) => setPointType(e.target.value as "SALES")}
                    />
                    <span>Sales (Revenue-Based)</span>
                  </label>
                </div>
              </div>

              {pointType === "STANDARD" ? (
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Points <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={formData.points}
                    onChange={(e) =>
                      setFormData({ ...formData, points: e.target.value })
                    }
                    placeholder="e.g., 1, 3, 5, 8, 13, 21"
                    min="1"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Tip: Use Fibonacci sequence for better estimation
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Sales Threshold <span className="text-red-500">*</span>
                  </label>
                  <p className="text-xs text-gray-600 mb-3">
                    Set revenue tiers for point calculations. Users accumulate
                    points based on how many times their sales reach each
                    threshold level.
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium mb-1 block">
                        Threshold
                      </label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={formData.salesMin}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            salesMin: e.target.value,
                          })
                        }
                        placeholder="e.g., 10000"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">
                        Points
                      </label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={formData.salesPoints}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            salesPoints: e.target.value,
                          })
                        }
                        placeholder="e.g., 5"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>
                <Input
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="What does this represent?"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="canEmployeeAssign"
                  checked={formData.canEmployeeAssign}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      canEmployeeAssign: e.target.checked,
                    })
                  }
                  className="w-4 h-4 cursor-pointer"
                />
                <label
                  htmlFor="canEmployeeAssign"
                  className="text-sm font-medium cursor-pointer"
                >
                  Allow employees to assign tasks to other employees
                </label>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex-1"
                >
                  {submitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {editingId ? "Update" : "Create"}
                </Button>
                <Button
                  onClick={closeDialog}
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

      <div className="bg-gray-50 p-4 rounded-lg border">
        <div className="relative max-w-xs">
          <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search points..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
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
      ) : manualPoints.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No story points defined yet
        </div>
      ) : (
        <div className="overflow-x-auto border rounded-lg">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left font-semibold">Title</th>
                <th className="px-6 py-3 text-left font-semibold">Type</th>
                <th className="px-6 py-3 text-left font-semibold">Value</th>
                <th className="px-6 py-3 text-left font-semibold">
                  Description
                </th>
                <th className="px-6 py-3 text-left font-semibold">
                  Employee Assign
                </th>
                <th className="px-6 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {manualPoints.map((point) => (
                <tr key={point.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">{point.title}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        point.type === "STANDARD"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-green-100 text-green-800"
                      }`}
                    >
                      {point.type}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {point.type === "STANDARD" ? (
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                        {point.points} pts
                      </span>
                    ) : (
                      <div className="text-xs space-y-1">
                        {point.salesThresholds?.map((t, idx) => (
                          <div key={idx} className="text-gray-600">
                            ৳{t.min}: {t.points} pts
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {point.description || "-"}
                  </td>
                  <td className="px-6 py-4">
                    {point.canEmployeeAssign ? (
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-medium">
                        Enabled
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs font-medium">
                        Disabled
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(point)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="hidden"
                      onClick={() => handleDelete(point.id)}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {total > 10 && (
        <div className="flex justify-center items-center gap-2 mt-4">
          <Button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            variant="outline"
            size="sm"
          >
            Previous
          </Button>
          <span className="px-4 py-2">{page}</span>
          <Button
            onClick={() => setPage(page + 1)}
            disabled={page * 10 >= total}
            variant="outline"
            size="sm"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}


