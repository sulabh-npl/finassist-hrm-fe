import { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { timeSheetApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const buildDefaultSchedule = () =>
  WEEKDAYS.reduce(
    (acc, day) => ({
      ...acc,
      [day]: { clockIn: "09:00", clockOut: "17:00" },
    }),
    {} as Record<string, { clockIn: string; clockOut: string }>,
  );

export interface CreatedShift {
  id: string;
  name: string;
}

interface CreateShiftDialogProps {
  projectId: string;
  onSuccess?: (shift: CreatedShift) => void;
}

export function CreateShiftDialog({
  projectId,
  onSuccess,
}: CreateShiftDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("Day");
  const [schedule, setSchedule] = useState(buildDefaultSchedule);
  const [earlyClockInMinutes, setEarlyClockInMinutes] = useState(120);
  const [lateClockInMinutes, setLateClockInMinutes] = useState(0);
  const [maxOvertimeMinutesPerDay, setMaxOvertimeMinutesPerDay] = useState(240);
  const [maxShiftDurationHours, setMaxShiftDurationHours] = useState(16);
  const { toast } = useToast();

  const resetForm = () => {
    setName("Day");
    setSchedule(buildDefaultSchedule());
    setEarlyClockInMinutes(120);
    setLateClockInMinutes(0);
    setMaxOvertimeMinutesPerDay(240);
    setMaxShiftDurationHours(16);
  };

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  const handleCreate = async () => {
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Shift name is required",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      const response = await timeSheetApi.createShift(projectId, {
        name: name.trim(),
        weekdaySchedule: schedule,
        earlyClockInMinutes,
        lateClockInMinutes,
        maxOvertimeMinutesPerDay,
        maxShiftDurationHours,
        isActive: true,
      });

      const created = response.data?.data ?? response.data;
      const shift: CreatedShift = {
        id: String(created.id),
        name: String(created.name || name.trim()),
      };

      toast({
        title: "Success",
        description: "Shift created successfully",
      });

      onSuccess?.(shift);
      setOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to create shift",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        className="flex w-full items-center justify-center gap-1.5 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 transition-colors"
      >
        <Plus className="h-4 w-4" />
        Create new shift
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Shift</DialogTitle>
            <DialogDescription>
              Define a weekly schedule for this shift.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Shift Name *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Day / Night / Custom"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {WEEKDAYS.map((day) => (
                <div key={day} className="border rounded-md p-3">
                  <p className="text-sm font-medium uppercase mb-2">{day}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="time"
                      value={schedule[day]?.clockIn || ""}
                      onChange={(e) =>
                        setSchedule((prev) => ({
                          ...prev,
                          [day]: {
                            ...(prev[day] || { clockOut: "" }),
                            clockIn: e.target.value,
                          },
                        }))
                      }
                    />
                    <Input
                      type="time"
                      value={schedule[day]?.clockOut || ""}
                      onChange={(e) =>
                        setSchedule((prev) => ({
                          ...prev,
                          [day]: {
                            ...(prev[day] || { clockIn: "" }),
                            clockOut: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium mb-3">Clock-in/Out Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">
                    Early Clock-in (minutes)
                  </label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={earlyClockInMinutes}
                    onChange={(e) =>
                      setEarlyClockInMinutes(
                        Math.max(0, parseInt(e.target.value) || 0),
                      )
                    }
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Allow clock-in before shift start
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Late Clock-in (minutes)
                  </label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={lateClockInMinutes}
                    onChange={(e) =>
                      setLateClockInMinutes(
                        Math.max(0, parseInt(e.target.value) || 0),
                      )
                    }
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Allow late clock-in after shift start
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium mb-3">Overtime Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">
                    Max Overtime Per Day (minutes)
                  </label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={maxOvertimeMinutesPerDay}
                    onChange={(e) =>
                      setMaxOvertimeMinutesPerDay(
                        Math.max(0, parseInt(e.target.value) || 0),
                      )
                    }
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Cap on daily overtime
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Max Shift Duration (hours)
                  </label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={maxShiftDurationHours}
                    onChange={(e) =>
                      setMaxShiftDurationHours(
                        Math.max(0, parseFloat(e.target.value) || 0),
                      )
                    }
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Maximum continuous work duration
                  </p>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={submitting}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void handleCreate();
                }}
              >
                {submitting && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Create Shift
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
