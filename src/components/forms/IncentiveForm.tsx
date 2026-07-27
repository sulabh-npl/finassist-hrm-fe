"use client";

import type React from "react";
import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface IncentiveFormProps {
    trigger?: React.ReactNode;
    departments: Array<{ id: string; name: string }>;
    onSubmit: (data: IncentiveFormData) => Promise<void>;
    initialData?: IncentiveFormData;
    isEditing?: boolean;
}

export interface IncentiveFormData {
    departmentId: string;
    storyPointThreshold: number;
    incentiveAmount: number;
    description?: string;
    isActive?: boolean;
}

const IncentiveForm: React.FC<IncentiveFormProps> = ({
    trigger,
    departments,
    onSubmit,
    initialData,
    isEditing = false,
}) => {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [formState, setFormState] = useState<"idle" | "submitting" | "success" | "error">("idle");

    const {
        register,
        handleSubmit,
        control,
        reset,
        formState: { errors },
    } = useForm<IncentiveFormData>({
        defaultValues: initialData || {
            departmentId: "",
            storyPointThreshold: 100,
            incentiveAmount: 0,
            description: "",
            isActive: true,
        },
    });

    const submitForm = async (data: IncentiveFormData) => {
        setFormState("submitting");
        try {
            await onSubmit({
                ...data,
                storyPointThreshold: parseInt(String(data.storyPointThreshold)),
                incentiveAmount: parseFloat(String(data.incentiveAmount)),
            });
            setFormState("success");
            toast.success(isEditing ? "Incentive updated" : "Incentive created");
            setIsDialogOpen(false);
            reset();
        } catch (error: any) {
            setFormState("error");
            toast.error(
                error?.response?.data?.message || "Failed to save incentive. Please try again.",
            );
        } finally {
            setFormState("idle");
        }
    };

    return (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
                {trigger || <Button>{isEditing ? "Edit Incentive" : "Add Incentive"}</Button>}
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? "Edit Incentive" : "Create New Incentive"}
                    </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit(submitForm)} className="space-y-4">
                    {/* Department Selection */}
                    <div>
                        <Label htmlFor="departmentId">Department *</Label>
                        <Controller
                            name="departmentId"
                            control={control}
                            rules={{ required: "Department is required" }}
                            render={({ field }) => (
                                <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger id="departmentId">
                                        <SelectValue placeholder="Select a department" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {departments.map((dept) => (
                                            <SelectItem key={dept.id} value={dept.id}>
                                                {dept.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                        {errors.departmentId && (
                            <p className="text-sm text-red-500 mt-1">
                                {errors.departmentId.message}
                            </p>
                        )}
                    </div>

                    {/* Story Point Threshold */}
                    <div>
                        <Label htmlFor="storyPointThreshold">Story Point Threshold *</Label>
                        <Input
                            id="storyPointThreshold"
                            type="number"
                            placeholder="e.g., 120"
                            {...register("storyPointThreshold", {
                                required: "Story point threshold is required",
                                min: { value: 1, message: "Must be greater than 0" },
                            })}
                        />
                        {errors.storyPointThreshold && (
                            <p className="text-sm text-red-500 mt-1">
                                {errors.storyPointThreshold.message}
                            </p>
                        )}
                    </div>

                    {/* Incentive Amount */}
                    <div>
                        <Label htmlFor="incentiveAmount">Incentive Amount ($) *</Label>
                        <Input
                            id="incentiveAmount"
                            type="number"
                            placeholder="e.g., 500.00"
                            step="0.01"
                            {...register("incentiveAmount", {
                                required: "Incentive amount is required",
                                min: { value: 0.01, message: "Must be greater than 0" },
                            })}
                        />
                        {errors.incentiveAmount && (
                            <p className="text-sm text-red-500 mt-1">
                                {errors.incentiveAmount.message}
                            </p>
                        )}
                    </div>

                    {/* Description */}
                    <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            placeholder="e.g., Bonus for reaching team targets"
                            {...register("description", {
                                maxLength: {
                                    value: 500,
                                    message: "Description must be less than 500 characters",
                                },
                            })}
                            rows={3}
                        />
                        {errors.description && (
                            <p className="text-sm text-red-500 mt-1">
                                {errors.description.message}
                            </p>
                        )}
                    </div>

                    {/* Active Toggle */}
                    <div className="flex items-center space-x-2">
                        <input
                            id="isActive"
                            type="checkbox"
                            {...register("isActive")}
                            className="w-4 h-4 rounded border-gray-300"
                        />
                        <Label htmlFor="isActive" className="cursor-pointer">
                            Active
                        </Label>
                    </div>

                    {/* Form Actions */}
                    <div className="flex gap-2 justify-end pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsDialogOpen(false)}
                            disabled={formState === "submitting"}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={formState === "submitting"}>
                            {formState === "submitting"
                                ? "Saving..."
                                : isEditing
                                  ? "Update"
                                  : "Create"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default IncentiveForm;
