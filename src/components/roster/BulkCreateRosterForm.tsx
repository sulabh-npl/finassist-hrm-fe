import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { rosterApi } from "@/utils/hrmApi";
import type { BulkCreateRosterInput, ShiftType } from "@/types/roster";

interface BulkCreateRosterFormProps {
  projectId: string;
  trigger?: React.ReactNode;
  employees: Array<{ id: string; firstName: string; lastName: string }>;
  shifts: Array<{ id: string; name: string; startTime: string; endTime: string }>;
  onSuccess?: () => void;
}

const SHIFT_TYPES: { value: ShiftType; label: string }[] = [
  { value: "MORNING", label: "Morning" },
  { value: "AFTERNOON", label: "Afternoon" },
  { value: "EVENING", label: "Evening" },
  { value: "NIGHT", label: "Night" },
  { value: "GRAVEYARD", label: "Graveyard" },
];

export default function BulkCreateRosterForm({
  projectId,
  trigger,
  employees,
  shifts,
  onSuccess,
}: BulkCreateRosterFormProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors },
  } = useForm<BulkCreateRosterInput>({
    defaultValues: {
      userId: "",
      shiftId: "",
      startDate: "",
      endDate: "",
      shiftType: "MORNING",
      notes: "",
      skipWeekends: false,
    },
  });

  const startDate = watch("startDate");
  const endDate = watch("endDate");

  const validateDates = (_value: string) => {
    if (!startDate || !endDate) return true;
    if (new Date(endDate) < new Date(startDate)) {
      return "End date must be after start date";
    }
    const daysDiff = Math.ceil(
      (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysDiff > 90) {
      return "Date range cannot exceed 90 days";
    }
    return true;
  };

  const onSubmit = async (data: BulkCreateRosterInput) => {
    setIsSubmitting(true);
    try {
      await rosterApi.bulkCreate(projectId, data);
      toast.success("Roster entries created successfully");
      setIsDialogOpen(false);
      reset();
      onSuccess?.();
    } catch (error: any) {
      const message = error?.response?.data?.message || "Failed to create roster entries";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        {trigger || <Button variant="outline">Bulk Add Roster</Button>}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bulk Create Roster Entries</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Employee Selection */}
          <div>
            <Label htmlFor="userId">Employee *</Label>
            <Controller
              name="userId"
              control={control}
              rules={{ required: "Employee is required" }}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="userId">
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.userId && (
              <p className="text-sm text-red-500 mt-1">{errors.userId.message}</p>
            )}
          </div>

          {/* Shift Selection */}
          <div>
            <Label htmlFor="shiftId">Shift *</Label>
            <Controller
              name="shiftId"
              control={control}
              rules={{ required: "Shift is required" }}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="shiftId">
                    <SelectValue placeholder="Select shift" />
                  </SelectTrigger>
                  <SelectContent>
                    {shifts.map((shift) => (
                      <SelectItem key={shift.id} value={shift.id}>
                        {shift.name} ({shift.startTime} - {shift.endTime})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.shiftId && (
              <p className="text-sm text-red-500 mt-1">{errors.shiftId.message}</p>
            )}
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                id="startDate"
                type="date"
                {...register("startDate", {
                  required: "Start date is required",
                  validate: validateDates,
                })}
              />
              {errors.startDate && (
                <p className="text-sm text-red-500 mt-1">{errors.startDate.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="endDate">End Date *</Label>
              <Input
                id="endDate"
                type="date"
                {...register("endDate", {
                  required: "End date is required",
                  validate: validateDates,
                })}
              />
              {errors.endDate && (
                <p className="text-sm text-red-500 mt-1">{errors.endDate.message}</p>
              )}
            </div>
          </div>

          {/* Shift Type */}
          <div>
            <Label htmlFor="shiftType">Shift Type *</Label>
            <Controller
              name="shiftType"
              control={control}
              rules={{ required: "Shift type is required" }}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="shiftType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SHIFT_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          {/* Skip Weekends */}
          <div className="flex items-center space-x-2">
            <Controller
              name="skipWeekends"
              control={control}
              render={({ field }) => (
                <Checkbox
                  id="skipWeekends"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <Label htmlFor="skipWeekends" className="cursor-pointer">
              Skip weekends (Saturday & Sunday)
            </Label>
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Additional notes..."
              {...register("notes")}
              rows={3}
            />
          </div>

          {/* Form Actions */}
          <div className="flex gap-2 justify-end pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Bulk Entries"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
