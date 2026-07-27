import { useEffect, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { leavesApi, timeSheetApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { Loader2, X } from "lucide-react";

interface LeaveRequest {
  id: string;
  leaveType: "MEDICAL" | "VACATION" | "OTHER";
  startDate: string;
  endDate: string;
  totalDuration: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reason?: string;
  comment?: string;
  appliedAt: string;
  employee?: {
    name: string;
  };
}

interface LeavePolicy {
  id: string;
  title: string;
  allowedDays: number;
  frequency: "MONTHLY" | "YEARLY";
  isActive: boolean;
}

export default function LeavesPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin, isHead, isManager, can } = useHrmAccess();
  const [view, setView] = useState<"my-leaves" | "all">("my-leaves");
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(10);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    leaveType: "VACATION",
    startDate: "",
    endDate: "",
    reason: "",
  });
  const [leavePolicies, setLeavePolicies] = useState<LeavePolicy[]>([]);
  const [policySaving, setPolicySaving] = useState(false);
  const [policyForm, setPolicyForm] = useState({
    title: "",
    allowedDays: 1,
    frequency: "MONTHLY" as "MONTHLY" | "YEARLY",
  });
  const { toast } = useToast();

  // Anyone who can review leaves for others: admins, HODs (department),
  // reporting managers (direct reports), or anyone granted MANAGE_LEAVES.
  const canReviewLeaves = isAdmin || isHead || isManager || can("MANAGE_LEAVES");
  // Leave policy configuration is an org-wide admin/granted action.
  const canManagePolicies = can("MANAGE_LEAVE_POLICIES");

  useEffect(() => {
    fetchLeaves();
  }, [page, view]);

  useEffect(() => {
    fetchLeavePolicies();
  }, [orgId]);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      let response;
      if (view === "my-leaves") {
        response = await leavesApi.getMyLeaves(orgId!, page, limit);
        if (response.data.success) {
          setLeaves(response.data.data);
          setTotal(response.data.pagination?.total || 0);
        }
      } else {
        response = await leavesApi.list(orgId!, page, limit);
        if (response.data.success) {
          setLeaves(response.data.data);
          setTotal(response.data.pagination?.total || 0);
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to fetch leaves",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchLeavePolicies = async () => {
    if (!orgId) return;
    try {
      const response = await timeSheetApi.listLeavePolicies(orgId);
      if (response.data.success) {
        setLeavePolicies(response.data.data || []);
      }
    } catch {
      // Keep leave screen working even when policy endpoint fails.
    }
  };

  const handleCreatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;

    try {
      setPolicySaving(true);
      await timeSheetApi.createLeavePolicy(orgId, policyForm);
      toast({
        title: "Success",
        description: "Leave policy created",
      });
      setPolicyForm({ title: "", allowedDays: 1, frequency: "MONTHLY" });
      await fetchLeavePolicies();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to create leave policy",
        variant: "destructive",
      });
    } finally {
      setPolicySaving(false);
    }
  };

  const togglePolicyStatus = async (policy: LeavePolicy) => {
    if (!orgId) return;

    try {
      await timeSheetApi.updateLeavePolicy(orgId, policy.id, {
        isActive: !policy.isActive,
      });
      await fetchLeavePolicies();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to update leave policy",
        variant: "destructive",
      });
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await leavesApi.approve(orgId!, id, { approvedBy: "current-user" });
      toast({
        title: "Success",
        description: "Leave request approved",
      });
      fetchLeaves();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to approve leave",
        variant: "destructive",
      });
    }
  };

  const handleReject = async (id: string) => {
    try {
      await leavesApi.reject(orgId!, id, { approvedBy: "current-user" });
      toast({
        title: "Success",
        description: "Leave request rejected",
      });
      fetchLeaves();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to reject leave",
        variant: "destructive",
      });
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.startDate || !formData.endDate) {
      toast({
        title: "Error",
        description: "Please select start and end dates",
        variant: "destructive",
      });
      return;
    }

    if (new Date(formData.startDate) > new Date(formData.endDate)) {
      toast({
        title: "Error",
        description: "Start date must be before end date",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      // Convert dates to ISO datetime format (add time component)
      const startDateTime = new Date(
        formData.startDate + "T00:00:00Z",
      ).toISOString();
      const endDateTime = new Date(
        formData.endDate + "T23:59:59Z",
      ).toISOString();

      await leavesApi.create(orgId!, {
        ...formData,
        startDate: startDateTime,
        endDate: endDateTime,
      });
      toast({
        title: "Success",
        description: "Leave request submitted successfully",
      });
      setShowRequestModal(false);
      setFormData({
        leaveType: "VACATION",
        startDate: "",
        endDate: "",
        reason: "",
      });
      fetchLeaves();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to submit leave request",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.ceil(total / limit);
  const getStatusBadge = (status: string) => {
    const styles = {
      PENDING: "bg-yellow-100 text-yellow-800",
      APPROVED: "bg-green-100 text-green-800",
      REJECTED: "bg-red-100 text-red-800",
    };
    return styles[status as keyof typeof styles] || "bg-gray-100 text-gray-800";
  };

  const getTypeBadge = (type: string) => {
    const styles = {
      MEDICAL: "bg-orange-100 text-orange-800",
      VACATION: "bg-blue-100 text-blue-800",
      OTHER: "bg-gray-100 text-gray-800",
    };
    return styles[type as keyof typeof styles] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Leave Requests</h1>
          <p className="text-gray-600 text-sm mt-1">
            Manage your leave requests and approvals
          </p>
        </div>
        <Button
          onClick={() => setShowRequestModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium"
        >
          + Request Leave
        </Button>
      </div>

      {canManagePolicies && (
        <div className="border rounded-lg bg-white p-4 space-y-4">
          <div>
            <h2 className="text-lg font-semibold">
              Leave Policy Settings (Admin)
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Configure leave types, allowed days, and frequency.
            </p>
          </div>

          <form
            onSubmit={handleCreatePolicy}
            className="grid grid-cols-1 md:grid-cols-4 gap-2"
          >
            <Input
              value={policyForm.title}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Casual / Sick / Custom"
              required
            />
            <Input
              type="number"
              min={1}
              value={policyForm.allowedDays}
              onChange={(e) =>
                setPolicyForm((prev) => ({
                  ...prev,
                  allowedDays: Number(e.target.value),
                }))
              }
              required
            />
            <select
              className="border border-gray-300 rounded-lg px-3 py-2"
              value={policyForm.frequency}
              onChange={(e) =>
                setPolicyForm((prev) => ({
                  ...prev,
                  frequency: e.target.value as "MONTHLY" | "YEARLY",
                }))
              }
            >
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
            </select>
            <Button type="submit" disabled={policySaving}>
              {policySaving ? "Saving..." : "Save Policy"}
            </Button>
          </form>

          {leavePolicies.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {leavePolicies.map((policy) => (
                <div
                  key={policy.id}
                  className="border rounded-md p-3 flex justify-between items-center"
                >
                  <div>
                    <p className="font-medium">{policy.title}</p>
                    <p className="text-xs text-gray-500">
                      {policy.allowedDays} day(s) / {policy.frequency}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => togglePolicyStatus(policy)}
                  >
                    {policy.isActive ? "Disable" : "Enable"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 border-b">
        <button
          onClick={() => {
            setView("my-leaves");
            setPage(1);
          }}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            view === "my-leaves"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-600 hover:text-gray-800"
          }`}
        >
          My Leaves
        </button>
        {canReviewLeaves && (
          <button
            onClick={() => {
              setView("all");
              setPage(1);
            }}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              view === "all"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-800"
            }`}
          >
            {isAdmin ? "All Requests" : "Team Requests"}
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : leaves.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed">
          <p className="text-gray-500 text-lg font-medium">
            No leave requests found
          </p>
          <p className="text-gray-400 text-sm mt-2">
            Request a leave to get started
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b">
                  {view === "all" && (
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Employee
                    </th>
                  )}
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    Type
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    Start Date
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    End Date
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    Days
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    Reason
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    Status
                  </th>
                  {view === "all" && (
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y">
                {leaves.map((leave) => (
                  <tr
                    key={leave.id}
                    className="hover:bg-blue-50 transition-colors"
                  >
                    {view === "all" && (
                      <td className="px-6 py-4 text-sm">
                        <p className="font-medium text-gray-900">
                          {leave.employee?.name || "-"}
                        </p>
                      </td>
                    )}
                    <td className="px-6 py-4 text-sm">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getTypeBadge(leave.leaveType)}`}
                      >
                        {leave.leaveType}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {new Date(leave.startDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {new Date(leave.endDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {(leave.totalDuration || 0).toFixed(1)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs">
                      <div className="truncate" title={leave.reason || "-"}>
                        {leave.reason || "-"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(leave.status)}`}
                      >
                        {leave.status}
                      </span>
                    </td>
                    {view === "all" && (
                      <td className="px-6 py-4 text-sm">
                        {leave.status === "PENDING" && canReviewLeaves && (
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleApprove(leave.id)}
                              className="text-green-600 border-green-600 hover:bg-green-50"
                            >
                              Approve
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleReject(leave.id)}
                              className="text-red-600 border-red-600 hover:bg-red-50"
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                        {leave.status !== "PENDING" && (
                          <span className="text-gray-400 text-xs">
                            No actions
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {leaves.length > 0 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
            className="hover:bg-blue-50"
          >
            Previous
          </Button>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">
              Page {page} of {totalPages || 1}
            </span>
            <span className="text-xs text-gray-500">
              ({total} total requests)
            </span>
          </div>
          <Button
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            className="hover:bg-blue-50"
          >
            Next
          </Button>
        </div>
      )}

      {/* Request Leave Modal */}
      {showRequestModal &&
        createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-blue-50 to-blue-100 sticky top-0">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Request Leave
                  </h2>
                  <p className="text-sm text-gray-600 mt-0.5">
                    Fill in your leave details
                  </p>
                </div>
                <button
                  onClick={() => setShowRequestModal(false)}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmitRequest} className="p-6 space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Leave Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    value={formData.leaveType}
                    onChange={(e) =>
                      setFormData({ ...formData, leaveType: e.target.value })
                    }
                    required
                  >
                    <option value="MEDICAL">Medical Leave</option>
                    <option value="VACATION">Vacation</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Start Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={formData.startDate}
                      onChange={(e) =>
                        setFormData({ ...formData, startDate: e.target.value })
                      }
                      className="w-full border-gray-300 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      End Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={formData.endDate}
                      onChange={(e) =>
                        setFormData({ ...formData, endDate: e.target.value })
                      }
                      className="w-full border-gray-300 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Reason{" "}
                    <span className="text-gray-400 font-normal">
                      (Optional)
                    </span>
                  </label>
                  <textarea
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                    value={formData.reason}
                    onChange={(e) =>
                      setFormData({ ...formData, reason: e.target.value })
                    }
                    placeholder="Provide a reason for your leave request..."
                    maxLength={500}
                    rows={3}
                  />
                  <div className="text-xs text-gray-500 mt-2">
                    {formData.reason.length}/500 characters
                  </div>
                </div>

                <div className="flex gap-3 pt-6 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowRequestModal(false)}
                    disabled={submitting}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium"
                  >
                    {submitting && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Submit Request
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


