import { useEffect, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { overtimePayRatesApi } from "@/utils/hrmApi";

interface OvertimePayRate {
  id: string;
  organizationId: string;
  name: string;
  hourlyRate: number; // Fixed hourly rate for overtime pay
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export default function OvertimePayPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access } = useAuth();
  const { toast } = useToast();

  const [rates, setRates] = useState<OvertimePayRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "Overtime Rate",
    hourlyRate: 0,
    description: "",
  });

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  useEffect(() => {
    fetchRates();
  }, [orgId]);

  const fetchRates = async () => {
    if (!orgId) return;
    try {
      setLoading(true);
      const response = await overtimePayRatesApi.list(orgId);
      if (response.data.success) {
        setRates(response.data.data || []);
      }
    } catch (error: any) {
      // If endpoint doesn't exist yet, just show empty state
      if (error.response?.status !== 404) {
        toast({
          title: "Error",
          description: error.response?.data?.message || "Failed to fetch rates",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;

    if (formData.hourlyRate <= 0) {
      toast({
        title: "Error",
        description: "Hourly rate must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    try {
      setFormLoading(true);
      const response = await overtimePayRatesApi.create(orgId, {
        name: formData.name,
        hourlyRate: formData.hourlyRate,
        description: formData.description,
        isActive: true,
      });

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Overtime pay rate created",
        });
        setFormData({ name: "Overtime Rate", hourlyRate: 0, description: "" });
        setShowForm(false);
        await fetchRates();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to create rate",
        variant: "destructive",
      });
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!orgId) return;

    try {
      setDeleteLoading(id);
      const response = await overtimePayRatesApi.delete(orgId, id);

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Overtime pay rate deleted",
        });
        await fetchRates();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to delete rate",
        variant: "destructive",
      });
    } finally {
      setDeleteLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Overtime Pay Rates</h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure overtime pay multipliers for your organization
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Rate
          </Button>
        )}
      </div>

      {showForm && isAdmin && (
        <div className="border rounded-lg bg-white p-4 space-y-4">
          <h2 className="font-semibold">New Overtime Pay Rate</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Rate Name</label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="e.g., Standard Overtime, Holiday Overtime"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium">Hourly Rate ($)</label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={formData.hourlyRate}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    hourlyRate: parseFloat(e.target.value),
                  })
                }
                placeholder="15.50"
                required
              />
              <p className="text-xs text-slate-500 mt-1">
                Fixed hourly rate paid for overtime hours
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">
                Description (optional)
              </label>
              <Input
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="When this rate applies"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={formLoading}>
                {formLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Rate"
                )}
              </Button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-lg border bg-white py-12">
          <Loader2 className="h-8 w-8 animate-spin text-slate-500" />
        </div>
      ) : rates.length === 0 ? (
        <div className="rounded-lg border bg-white p-12 text-center">
          <p className="text-slate-500">
            No overtime pay rates configured yet.
          </p>
          {isAdmin && (
            <Button onClick={() => setShowForm(true)} className="mt-4">
              Create First Rate
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-6 py-3 text-left font-semibold">Name</th>
                <th className="px-6 py-3 text-left font-semibold">
                  Hourly Rate
                </th>
                <th className="px-6 py-3 text-left font-semibold">
                  Description
                </th>
                <th className="px-6 py-3 text-left font-semibold">Status</th>
                {isAdmin && (
                  <th className="px-6 py-3 text-left font-semibold">Action</th>
                )}
              </tr>
            </thead>
            <tbody>
              {rates.map((rate) => (
                <tr key={rate.id} className="border-b hover:bg-slate-50">
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {rate.name}
                  </td>
                  <td className="px-6 py-3 text-slate-700">
                    ${rate.hourlyRate.toFixed(2)}/hr
                  </td>
                  <td className="px-6 py-3 text-slate-600">
                    {rate.description || "-"}
                  </td>
                  <td className="px-6 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        rate.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {rate.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-6 py-3">
                      <button
                        onClick={() => handleDelete(rate.id)}
                        disabled={deleteLoading === rate.id}
                        className="text-red-600 hover:text-red-800 disabled:opacity-50"
                      >
                        {deleteLoading === rate.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="rounded-lg border bg-blue-50 p-4">
        <h3 className="font-medium text-blue-900 mb-2">How it works</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Set a fixed hourly rate for overtime pay (e.g., $20/hour)</li>
          <li>• Works for both hourly and monthly salaried employees</li>
          <li>• Overtime pay is calculated as: Hourly Rate × Overtime Hours</li>
          <li>
            • Overtime hours are automatically tracked from attendance records
          </li>
          <li>• Displayed on payslips during payroll generation</li>
        </ul>
      </div>
    </div>
  );
}


