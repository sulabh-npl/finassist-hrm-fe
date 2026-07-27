import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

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
import DateInput from "@/components/base/DateInput";
import { useProject } from "@/providers/project-provider";
import type { SKUBatch } from "@/types/inventory";
import { updateBatch, type UpdateBatchInput } from "./api";
import { Textarea } from "@/components/ui/textarea";

const getErrorMessage = (error: unknown, fallback: string) => {
    if (
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof error.response === "object" &&
        error.response !== null &&
        "data" in error.response &&
        typeof error.response.data === "object" &&
        error.response.data !== null &&
        "message" in error.response.data &&
        typeof error.response.data.message === "string"
    ) {
        return error.response.data.message;
    }

    return fallback;
};

// Native date inputs expect "YYYY-MM-DD"; API returns ISO datetime strings.
const toDateInputValue = (value?: string | null) => (value ? value.slice(0, 10) : "");

type BatchDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    batch?: SKUBatch;
    onSuccess?: (batch: SKUBatch) => void;
};

type FormState = {
    batchNumber: string;
    manufactureDate: string;
    expiryDate: string;
    description: string;
};

const EMPTY_FORM: FormState = {
    batchNumber: "",
    manufactureDate: "",
    expiryDate: "",
    description: ""
};

export function BatchDialog({ open, onOpenChange, batch, onSuccess }: BatchDialogProps) {
    const { projectId } = useProject();
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) {
            return;
        }

        if (batch) {
            setForm({
                batchNumber: batch.batchNumber || "",
                manufactureDate: toDateInputValue(batch.manufactureDate),
                expiryDate: toDateInputValue(batch.expiryDate),
                description: batch.description || "",
            });
        } else {
            setForm(EMPTY_FORM);
        }

        setError(null);
    }, [open, batch]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleSubmit = async () => {
        if (!projectId || !batch) {
            setError("Missing project context");
            return;
        }

        if (!form.batchNumber.trim()) {
            setError("Batch number is required");
            return;
        }

        if (form.manufactureDate && form.expiryDate && form.expiryDate < form.manufactureDate) {
            setError("Expiry date cannot be before the manufacture date");
            return;
        }

        try {
            setSaving(true);
            setError(null);

            const payload: UpdateBatchInput = {
                batchNumber: form.batchNumber.trim(),
                manufactureDate: form.manufactureDate || null,
                expiryDate: form.expiryDate || null,
                description: form.description || "",
            };

            const saved = await updateBatch(projectId, batch.id, payload);
            onSuccess?.(saved);
            onOpenChange(false);
        } catch (err: unknown) {
            setError(getErrorMessage(err, "Failed to update batch"));
        } finally {
            setSaving(false);
        }
    };

    const labelClasses = "block text-[11px] font-medium leading-[14px] text-[#414844] mb-1";
    const inputClasses =
        "w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 shadow-none";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-[#f8f9ff] rounded-xl shadow-lg [&>button]:hidden">
                <DialogHeader className="flex flex-row items-start justify-between px-6 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                    <div>
                        <DialogTitle className="text-[24px] leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                            Edit Batch
                        </DialogTitle>
                        <DialogDescription className="text-sm text-[#414844]">
                            Update the batch number and manufacture/expiry dates.
                        </DialogDescription>
                    </div>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {error && (
                        <div className="rounded border border-[#ba1a1a] bg-[#ffdad6] p-3 text-sm text-[#93000a]">
                            {error}
                        </div>
                    )}

                    <div className="grid gap-x-6 gap-y-4">
                        <div>
                            <label htmlFor="batch-number" className={labelClasses}>
                                Batch Number <span className="text-[#ba1a1a]">*</span>
                            </label>
                            <Input
                                id="batch-number"
                                placeholder="BATCH-001"
                                maxLength={100}
                                value={form.batchNumber}
                                onChange={(e) => setField("batchNumber", e.target.value)}
                                className={inputClasses}
                            />
                        </div>

                        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="batch-manufacture-date" className={labelClasses}>
                                    Manufacture Date
                                </label>
                                <DateInput
                                    id="batch-manufacture-date"
                                    value={form.manufactureDate}
                                    onChange={(value) => setField("manufactureDate", value)}
                                    className={inputClasses}
                                />
                            </div>

                            <div>
                                <label htmlFor="batch-expiry-date" className={labelClasses}>
                                    Expiry Date
                                </label>
                                <DateInput
                                    id="batch-expiry-date"
                                    value={form.expiryDate}
                                    onChange={(value) => setField("expiryDate", value)}
                                    className={inputClasses}
                                    min={form.manufactureDate || undefined}
                                />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="description" className={labelClasses}>
                                Description
                            </label>
                            <Textarea
                                id="description"
                                placeholder="Enter description"
                                maxLength={100}
                                value={form.description}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, description: e.target.value }))
                                }
                                className={inputClasses}
                            />
                        </div>
                    </div>
                </div>

                <DialogFooter className="p-6 border-t border-[#c1c8c2] bg-white flex flex-col md:flex-row items-center justify-end gap-3 m-0">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={saving}
                        className="px-4 py-2 text-[12px] font-semibold text-[#414844] bg-transparent border border-[#c1c8c2] rounded hover:bg-[#eff4ff] transition-colors w-full md:w-auto h-10 shadow-none"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => void handleSubmit()}
                        disabled={saving}
                        className="px-4 py-2 text-[12px] font-semibold text-white bg-[#1b4332] rounded hover:bg-[#1b4332]/90 transition-opacity flex items-center justify-center gap-2 w-full md:w-auto h-10 border-none shadow-sm"
                    >
                        {saving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <span>Update Batch</span>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
