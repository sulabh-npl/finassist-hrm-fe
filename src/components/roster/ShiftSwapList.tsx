import { useEffect, useState, type ReactElement } from "react";
import { useOrg } from "@/providers/org-provider";
import { useAuth } from "@/providers/auth-provider";
import { shiftSwapApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import type { ShiftSwapRequest, ShiftSwapStatus } from "@/types/roster";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Search, Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";

interface ShiftSwapListProps {
  view?: "all" | "my-requests";
  onRefresh?: () => void;
}

export function ShiftSwapList({ view = "all", onRefresh }: ShiftSwapListProps) {
  const { orgId, isOwner } = useOrg();
  const { user } = useAuth();
  const { toast } = useToast();

  const [swapRequests, setSwapRequests] = useState<ShiftSwapRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ShiftSwapStatus | "ALL">("ALL");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Approval/Rejection dialog state
  const [approvalDialog, setApprovalDialog] = useState<{
    open: boolean;
    requestId: string;
    action: "approve" | "reject";
  }>({ open: false, requestId: "", action: "approve" });
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    fetchSwapRequests();
  }, [orgId, view, statusFilter]);

  const fetchSwapRequests = async () => {
    if (!orgId) return;

    setLoading(true);
    try {
      const filters: any = {};
      if (statusFilter !== "ALL") {
        filters.status = statusFilter;
      }

      const response =
        view === "my-requests"
          ? await shiftSwapApi.getMyRequests(orgId)
          : await shiftSwapApi.list(orgId, filters);

      setSwapRequests(response.data.data || []);
    } catch (error: any) {
      console.error("Failed to fetch swap requests:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to load swap requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    if (!orgId) return;

    setActionLoading(requestId);
    try {
      await shiftSwapApi.approve(orgId, requestId, { approved: true });
      toast({
        title: "Success",
        description: "Shift swap request approved successfully",
      });
      fetchSwapRequests();
      onRefresh?.();
    } catch (error: any) {
      console.error("Failed to approve request:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to approve request",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
      setApprovalDialog({ open: false, requestId: "", action: "approve" });
    }
  };

  const handleReject = async (requestId: string, reason?: string) => {
    if (!orgId) return;

    setActionLoading(requestId);
    try {
      await shiftSwapApi.approve(orgId, requestId, {
        approved: false,
        rejectedReason: reason,
      });
      toast({
        title: "Success",
        description: "Shift swap request rejected",
      });
      fetchSwapRequests();
      onRefresh?.();
    } catch (error: any) {
      console.error("Failed to reject request:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to reject request",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
      setApprovalDialog({ open: false, requestId: "", action: "approve" });
      setRejectionReason("");
    }
  };

  const handleCancel = async (requestId: string) => {
    if (!orgId) return;

    if (!confirm("Are you sure you want to cancel this swap request?")) return;

    setActionLoading(requestId);
    try {
      await shiftSwapApi.cancel(orgId, requestId);
      toast({
        title: "Success",
        description: "Swap request cancelled successfully",
      });
      fetchSwapRequests();
      onRefresh?.();
    } catch (error: any) {
      console.error("Failed to cancel request:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to cancel request",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: ShiftSwapStatus) => {
    const variants: Record<ShiftSwapStatus, { variant: any; icon: ReactElement }> = {
      PENDING: {
        variant: "outline",
        icon: <Clock className="h-3 w-3" />,
      },
      APPROVED: {
        variant: "default",
        icon: <CheckCircle2 className="h-3 w-3" />,
      },
      REJECTED: {
        variant: "destructive",
        icon: <XCircle className="h-3 w-3" />,
      },
      EXPIRED: {
        variant: "secondary",
        icon: <Clock className="h-3 w-3" />,
      },
    };

    const config = variants[status];
    return (
      <Badge variant={config.variant} className="gap-1">
        {config.icon}
        {status}
      </Badge>
    );
  };

  const filteredRequests = swapRequests.filter((request) => {
    const matchesSearch =
      searchQuery === "" ||
      request.requesterRoster?.employee?.name
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      request.reason?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  const formatDateTime = (dateTime?: string) => {
    if (!dateTime) return "-";
    return new Date(dateTime).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const formatDate = (date?: string) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-US", { dateStyle: "medium" });
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by employee or reason..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as ShiftSwapStatus | "ALL")}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Status</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="APPROVED">Approved</SelectItem>
            <SelectItem value="REJECTED">Rejected</SelectItem>
            <SelectItem value="EXPIRED">Expired</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No swap requests found</p>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Shift Details</TableHead>
                <TableHead>Target Employee</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date Requested</TableHead>
                {(isOwner || view === "my-requests") && <TableHead>Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">
                    {request.requesterRoster?.employee?.name || "N/A"}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1 text-sm">
                      <div className="font-medium">
                        {request.requesterRoster?.shiftType || "N/A"}
                      </div>
                      <div className="text-muted-foreground">
                        {formatDate(request.requesterRoster?.date)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDateTime(request.requesterRoster?.startDateTime)} -{" "}
                        {new Date(
                          request.requesterRoster?.endDateTime || ""
                        ).toLocaleTimeString("en-US", { timeStyle: "short" })}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {request.targetId ? (
                      <span className="text-sm">Target specified</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">Open request</span>
                    )}
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <p className="truncate text-sm">{request.reason || "-"}</p>
                  </TableCell>
                  <TableCell>{getStatusBadge(request.status)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(request.createdAt)}
                  </TableCell>
                  {(isOwner || view === "my-requests") && (
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {isOwner && request.status === "PENDING" && (
                          <>
                            <Button
                              size="sm"
                              variant="default"
                              disabled={actionLoading === request.id}
                              onClick={() =>
                                setApprovalDialog({
                                  open: true,
                                  requestId: request.id,
                                  action: "approve",
                                })
                              }
                            >
                              {actionLoading === request.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                "Approve"
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={actionLoading === request.id}
                              onClick={() =>
                                setApprovalDialog({
                                  open: true,
                                  requestId: request.id,
                                  action: "reject",
                                })
                              }
                            >
                              Reject
                            </Button>
                          </>
                        )}
                        {view === "my-requests" &&
                          request.status === "PENDING" &&
                          request.requesterId === user?.id && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={actionLoading === request.id}
                              onClick={() => handleCancel(request.id)}
                            >
                              {actionLoading === request.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                "Cancel"
                              )}
                            </Button>
                          )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Approval/Rejection Dialog */}
      <Dialog
        open={approvalDialog.open}
        onOpenChange={(open) =>
          setApprovalDialog({ ...approvalDialog, open })
        }
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {approvalDialog.action === "approve"
                ? "Approve Swap Request"
                : "Reject Swap Request"}
            </DialogTitle>
            <DialogDescription>
              {approvalDialog.action === "approve"
                ? "Are you sure you want to approve this shift swap request?"
                : "Please provide a reason for rejecting this swap request."}
            </DialogDescription>
          </DialogHeader>

          {approvalDialog.action === "reject" && (
            <div className="space-y-2">
              <Label htmlFor="rejection-reason">Rejection Reason</Label>
              <Textarea
                id="rejection-reason"
                placeholder="Enter reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
              />
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                setApprovalDialog({ open: false, requestId: "", action: "approve" })
              }
              disabled={actionLoading !== null}
            >
              Cancel
            </Button>
            <Button
              variant={approvalDialog.action === "approve" ? "default" : "destructive"}
              onClick={() =>
                approvalDialog.action === "approve"
                  ? handleApprove(approvalDialog.requestId)
                  : handleReject(approvalDialog.requestId, rejectionReason)
              }
              disabled={
                actionLoading !== null ||
                (approvalDialog.action === "reject" && !rejectionReason.trim())
              }
            >
              {actionLoading !== null ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {approvalDialog.action === "approve" ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
