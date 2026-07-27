import { useEffect, useState } from "react";
import { useOrg } from "@/providers/org-provider";
import { shiftSwapApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import type { DutyRoster, ShiftType } from "@/types/roster";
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
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Calendar, Clock, Loader2, User, CheckCircle2 } from "lucide-react";

interface AvailableShiftsProps {
  onAccept?: () => void;
}

export function AvailableShifts({ onAccept }: AvailableShiftsProps) {
  const { orgId } = useOrg();
  const { toast } = useToast();

  const [availableShifts, setAvailableShifts] = useState<DutyRoster[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [shiftTypeFilter, setShiftTypeFilter] = useState<ShiftType | "ALL">("ALL");

  // Confirmation dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    shift: DutyRoster | null;
  }>({ open: false, shift: null });

  useEffect(() => {
    fetchAvailableShifts();
  }, [orgId, startDate, endDate, shiftTypeFilter]);

  const fetchAvailableShifts = async () => {
    if (!orgId) return;

    setLoading(true);
    try {
      const filters: any = {};
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;
      if (shiftTypeFilter !== "ALL") filters.shiftType = shiftTypeFilter;

      const response = await shiftSwapApi.getAvailable(orgId, filters);
      setAvailableShifts(response.data.data || []);
    } catch (error: any) {
      console.error("Failed to fetch available shifts:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to load available shifts",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptShift = async (shiftId: string) => {
    if (!orgId) return;

    setActionLoading(shiftId);
    try {
      await shiftSwapApi.accept(orgId, shiftId);
      toast({
        title: "Success",
        description: "Shift accepted successfully",
      });
      fetchAvailableShifts();
      onAccept?.();
      setConfirmDialog({ open: false, shift: null });
    } catch (error: any) {
      console.error("Failed to accept shift:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to accept shift",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const getShiftTypeBadge = (shiftType: ShiftType) => {
    const variants: Record<ShiftType, { variant: any; label: string }> = {
      MORNING: { variant: "default", label: "Morning" },
      AFTERNOON: { variant: "secondary", label: "Afternoon" },
      EVENING: { variant: "outline", label: "Evening" },
      NIGHT: { variant: "destructive", label: "Night" },
      GRAVEYARD: { variant: "destructive", label: "Graveyard" },
    };

    const config = variants[shiftType];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const formatTime = (dateTime?: string) => {
    if (!dateTime) return "-";
    return new Date(dateTime).toLocaleTimeString("en-US", { timeStyle: "short" });
  };

  const formatDate = (date?: string) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-US", { dateStyle: "medium" });
  };

  const calculateDuration = (start?: string, end?: string) => {
    if (!start || !end) return "-";
    const startTime = new Date(start);
    const endTime = new Date(end);
    const durationMs = endTime.getTime() - startTime.getTime();
    const hours = Math.floor(durationMs / (1000 * 60 * 60));
    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="start-date">Start Date</Label>
          <Input
            id="start-date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="end-date">End Date</Label>
          <Input
            id="end-date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="shift-type">Shift Type</Label>
          <Select
            value={shiftTypeFilter}
            onValueChange={(value) => setShiftTypeFilter(value as ShiftType | "ALL")}
          >
            <SelectTrigger id="shift-type">
              <SelectValue placeholder="Filter by shift type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Shifts</SelectItem>
              <SelectItem value="MORNING">Morning</SelectItem>
              <SelectItem value="AFTERNOON">Afternoon</SelectItem>
              <SelectItem value="EVENING">Evening</SelectItem>
              <SelectItem value="NIGHT">Night</SelectItem>
              <SelectItem value="GRAVEYARD">Graveyard</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Available Shifts Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : availableShifts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No available shifts found</p>
          <p className="text-sm text-muted-foreground mt-2">
            Try adjusting your filters to see more results
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {availableShifts.map((shift) => (
            <Card key={shift.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{shift.shift?.name || "Shift"}</CardTitle>
                  {getShiftTypeBadge(shift.shiftType)}
                </div>
                <CardDescription>
                  <div className="flex items-center gap-1 text-sm">
                    <User className="h-3 w-3" />
                    {shift.employee?.name || "N/A"}
                  </div>
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1 space-y-3">
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <Calendar className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Date</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(shift.date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Clock className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Time</p>
                      <p className="text-sm text-muted-foreground">
                        {formatTime(shift.startDateTime)} - {formatTime(shift.endDateTime)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Duration: {calculateDuration(shift.startDateTime, shift.endDateTime)}
                      </p>
                    </div>
                  </div>
                </div>

                {shift.notes && (
                  <div className="pt-2 border-t">
                    <p className="text-sm font-medium mb-1">Notes</p>
                    <p className="text-sm text-muted-foreground">{shift.notes}</p>
                  </div>
                )}
              </CardContent>

              <CardFooter>
                <Button
                  className="w-full"
                  disabled={actionLoading === shift.id}
                  onClick={() => setConfirmDialog({ open: true, shift })}
                >
                  {actionLoading === shift.id ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Accepting...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Accept Shift
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Confirmation Dialog */}
      <Dialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accept Shift</DialogTitle>
            <DialogDescription>
              Are you sure you want to accept this shift?
            </DialogDescription>
          </DialogHeader>

          {confirmDialog.shift && (
            <div className="space-y-4 py-4">
              <div className="rounded-lg border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Shift Type</span>
                  {getShiftTypeBadge(confirmDialog.shift.shiftType)}
                </div>

                <div className="flex justify-between">
                  <span className="text-sm font-medium">Date</span>
                  <span className="text-sm text-muted-foreground">
                    {formatDate(confirmDialog.shift.date)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-sm font-medium">Time</span>
                  <span className="text-sm text-muted-foreground">
                    {formatTime(confirmDialog.shift.startDateTime)} -{" "}
                    {formatTime(confirmDialog.shift.endDateTime)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-sm font-medium">Duration</span>
                  <span className="text-sm text-muted-foreground">
                    {calculateDuration(
                      confirmDialog.shift.startDateTime,
                      confirmDialog.shift.endDateTime
                    )}
                  </span>
                </div>

                {confirmDialog.shift.notes && (
                  <div className="pt-2 border-t">
                    <p className="text-sm font-medium mb-1">Notes</p>
                    <p className="text-sm text-muted-foreground">
                      {confirmDialog.shift.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDialog({ open: false, shift: null })}
              disabled={actionLoading !== null}
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                confirmDialog.shift && handleAcceptShift(confirmDialog.shift.id)
              }
              disabled={actionLoading !== null}
            >
              {actionLoading !== null ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Accepting...
                </>
              ) : (
                "Confirm"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
