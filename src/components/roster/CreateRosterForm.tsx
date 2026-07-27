import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import type { CreateRosterInput, ShiftType } from "@/types/roster";

interface CreateRosterFormProps {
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

export default function CreateRosterForm({
  projectId,
  trigger,
  employees,
  shifts,
  onSuccess,
}: CreateRosterFormProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateRosterInput>({
    defaultValues: {
      userId: "",
      shiftId: "",
      date: "",
      shiftType: "MORNING",
      startDateTime: "",
      endDateTime: "",
      notes: "",
    },
  });

  const selectedDate = watch("date");
  const selectedShift = watch("shiftId");

  // Auto-fill start and end times when date and shift are selected
  const handleShiftChange = (shiftId: string) => {
    const shift = shifts.find((s) => s.id === shiftId);
    if (shift && selectedDate) {
      setValue("startDateTime", `${selectedDate}T${shift.startTime}`);
      setValue("endDateTime", `${selectedDate}T${shift.endTime}`);
    }
  };

  const handleDateChange = (date: string) => {
    if (selectedShift) {
      const shift = shifts.find((s) => s.id === selectedShift);
      if (shift) {
        setValue("startDateTime", `${date}T${shift.startTime}`);
        setValue("endDateTime", `${date}T${shift.endTime}`);
      }
    }
  };

  const onSubmit = async (data: CreateRosterInput) => {
    setIsSubmitting(true);
    try {
      await rosterApi.create(projectId, data);
      toast.success("Roster entry created successfully");
      setIsDialogOpen(false);
      reset();
      onSuccess?.();
    } catch (error: any) {
      const message = error?.response?.data?.message || "Failed to create roster entry";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        {trigger || <Button>Add Roster Entry</Button>}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Roster Entry</DialogTitle>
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
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    handleShiftChange(value);
                  }}
                >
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

          {/* Date */}
          <div>
            <Label htmlFor="date">Date *</Label>
            <Input
              id="date"
              type="date"
              {...register("date", { required: "Date is required" })}
              onChange={(e) => {
                register("date").onChange(e);
                handleDateChange(e.target.value);
              }}
            />
            {errors.date && (
              <p className="text-sm text-red-500 mt-1">{errors.date.message}</p>
            )}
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
              {isSubmitting ? "Creating..." : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
