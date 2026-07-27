import { useEffect, useState } from "react";
import { useOrg } from "@/providers/org-provider";
import { useAuth } from "@/providers/auth-provider";
import { shiftSwapApi, rosterApi, employeesApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import type { DutyRoster, CreateShiftSwapInput } from "@/types/roster";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, CalendarClock, Users } from "lucide-react";

interface CreateSwapRequestProps {
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

interface Employee {
  id: string;
  name: string;
  jobTitle?: string;
}

export function CreateSwapRequest({
  trigger,
  onSuccess,
}: CreateSwapRequestProps) {
  const { orgId } = useOrg();
  const { user } = useAuth();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [myRosters, setMyRosters] = useState<DutyRoster[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loadingRosters, setLoadingRosters] = useState(false);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  // Form state
  const [selectedRosterId, setSelectedRosterId] = useState("");
  const [targetEmployeeId, setTargetEmployeeId] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) {
      fetchMyRosters();
      fetchEmployees();
    }
  }, [open, orgId]);

  const fetchMyRosters = async () => {
    if (!orgId || !user?.id) return;

    setLoadingRosters(true);
    try {
      const response = await rosterApi.list(orgId, {
        userId: user.id,
        status: "SCHEDULED,CONFIRMED",
        startDate: new Date().toISOString().split("T")[0],
      });

      setMyRosters(response.data.data || []);
    } catch (error: any) {
      console.error("Failed to fetch rosters:", error);
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to load your shifts",
        variant: "destructive",
      });
    } finally {
      setLoadingRosters(false);
    }
  };

  const fetchEmployees = async () => {
    if (!orgId) return;

    setLoadingEmployees(true);
    try {
      const response = await employeesApi.list(orgId, 1, 100);

      const employeeList = response.data.data || [];
      // Filter out current user
      setEmployees(employeeList.filter((emp: Employee) => emp.id !== user?.id));
    } catch (error: any) {
      console.error("Failed to fetch employees:", error);
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to load employees",
        variant: "destructive",
      });
    } finally {
      setLoadingEmployees(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedRosterId) {
      toast({
        title: "Validation Error",
        description: "Please select a shift to swap",
        variant: "destructive",
      });
      return;
    }

    if (!orgId) return;

    setLoading(true);
    try {
      const data: CreateShiftSwapInput = {
        requesterRosterId: selectedRosterId,
        reason: reason.trim() || undefined,
      };

      // Only add targetId if a specific employee is selected
      if (targetEmployeeId && targetEmployeeId !== "open") {
        data.targetId = targetEmployeeId;
      }

      await shiftSwapApi.create(orgId, data);

      toast({
        title: "Success",
        description: "Shift swap request created successfully",
      });

      // Reset form
      setSelectedRosterId("");
      setTargetEmployeeId("");
      setReason("");
      setOpen(false);
      onSuccess?.();
    } catch (error: any) {
      console.error("Failed to create swap request:", error);
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to create swap request",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date?: string) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-US", { dateStyle: "medium" });
  };

  const formatTime = (dateTime?: string) => {
    if (!dateTime) return "-";
    return new Date(dateTime).toLocaleTimeString("en-US", {
      timeStyle: "short",
    });
  };

  const selectedRoster = myRosters.find((r) => r.id === selectedRosterId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <CalendarClock className="mr-2 h-4 w-4" />
            Request Shift Swap
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Request Shift Swap</DialogTitle>
          <DialogDescription>
            Select one of your upcoming shifts to swap with another employee
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Select Your Shift */}
          <div className="space-y-2">
            <Label htmlFor="roster-select">
              Your Shift to Swap <span className="text-destructive">*</span>
            </Label>
            {loadingRosters ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : myRosters.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">
                No upcoming shifts available for swapping
              </p>
            ) : (
              <Select
                value={selectedRosterId}
                onValueChange={setSelectedRosterId}
              >
                <SelectTrigger id="roster-select">
                  <SelectValue placeholder="Select a shift to swap" />
                </SelectTrigger>
                <SelectContent>
                  {myRosters.map((roster) => (
                    <SelectItem key={roster.id} value={roster.id}>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{roster.shiftType}</Badge>
                        <span>
                          {formatDate(roster.date)} -{" "}
                          {formatTime(roster.startDateTime)} to{" "}
                          {formatTime(roster.endDateTime)}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {selectedRoster && (
              <div className="mt-3 rounded-lg border p-4 bg-muted/50">
                <h4 className="font-medium text-sm mb-2">
                  Selected Shift Details
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shift Type:</span>
                    <Badge variant="outline">{selectedRoster.shiftType}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date:</span>
                    <span>{formatDate(selectedRoster.date)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time:</span>
                    <span>
                      {formatTime(selectedRoster.startDateTime)} -{" "}
                      {formatTime(selectedRoster.endDateTime)}
                    </span>
                  </div>
                  {selectedRoster.shift?.name && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shift Name:</span>
                      <span>{selectedRoster.shift.name}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Target Employee (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="employee-select">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Target Employee (Optional)
              </div>
            </Label>
            <p className="text-sm text-muted-foreground">
              Leave as "Open Request" to allow any employee to accept, or select
              a specific employee
            </p>
            {loadingEmployees ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <Select
                value={targetEmployeeId}
                onValueChange={setTargetEmployeeId}
              >
                <SelectTrigger id="employee-select">
                  <SelectValue placeholder="Open Request (Any Employee)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">
                    <span className="font-medium">
                      Open Request (Any Employee)
                    </span>
                  </SelectItem>
                  {employees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      <div className="flex flex-col">
                        <span>{employee.name}</span>
                        {employee.jobTitle && (
                          <span className="text-xs text-muted-foreground">
                            {employee.jobTitle}
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Swap</Label>
            <Textarea
              id="reason"
              placeholder="Provide a reason for requesting this shift swap (optional)..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right">
              {reason.length}/500 characters
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !selectedRosterId}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Request"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
