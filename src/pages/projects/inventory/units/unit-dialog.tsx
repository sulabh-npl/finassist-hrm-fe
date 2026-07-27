import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useProject } from "@/providers/project-provider";
import type { UnitOfMeasure, UnitOfMeasureType } from "@/types/inventory";
import { createUnit, updateUnit, type CreateUnitInput, type UpdateUnitInput } from "./api";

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

type UnitDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    unit?: UnitOfMeasure;
    onSuccess?: (unit: UnitOfMeasure) => void;
};

type FormState = {
    name: string;
    description: string;
    symbol: string;
    type: UnitOfMeasureType;
    isBaseUnit: boolean;
    conversionFactor: string;
};

const EMPTY_FORM: FormState = {
    name: "",
    description: "",
    symbol: "",
    type: "COUNT",
    isBaseUnit: false,
    conversionFactor: "1",
};

const UNIT_TYPE_OPTIONS: Array<{ value: UnitOfMeasureType; label: string }> = [
    { value: "COUNT", label: "Count" },
    { value: "WEIGHT", label: "Weight" },
    { value: "VOLUME", label: "Volume" },
    { value: "LENGTH", label: "Length" },
    { value: "AREA", label: "Area" },
];

export function UnitDialog({ open, onOpenChange, unit, onSuccess }: UnitDialogProps) {
    const { projectId } = useProject();
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const editing = Boolean(unit?.id);

    useEffect(() => {
        if (!open) {
            return;
        }

        if (unit) {
            setForm({
                name: unit.name || "",
                description: unit.description || "",
                symbol: unit.symbol || "",
                type: unit.type,
                isBaseUnit: unit.isBaseUnit,
                conversionFactor: String(unit.conversionFactor ?? 1),
            });
        } else {
            setForm(EMPTY_FORM);
        }

        setError(null);
    }, [open, unit]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleSubmit = async () => {
        if (!projectId) {
            setError("Missing project context");
            return;
        }

        if (!form.name.trim()) {
            setError("Unit name is required");
            return;
        }

        if (!form.symbol.trim()) {
            setError("Unit symbol is required");
            return;
        }

        const conversionFactor = Number(form.conversionFactor);
        if (!editing && (!Number.isFinite(conversionFactor) || conversionFactor <= 0)) {
            setError("Conversion factor must be greater than zero");
            return;
        }

        try {
            setSaving(true);
            setError(null);

            let saved: UnitOfMeasure;

            if (editing && unit) {
                const payload: UpdateUnitInput = {
                    name: form.name.trim(),
                    description: form.description.trim() || null,
                    symbol: form.symbol.trim(),
                };
                saved = await updateUnit(projectId, unit.id, payload);
            } else {
                const payload: CreateUnitInput = {
                    name: form.name.trim(),
                    description: form.description.trim() || null,
                    symbol: form.symbol.trim(),
                    type: form.type,
                    isBaseUnit: form.isBaseUnit,
                    conversionFactor,
                };
                saved = await createUnit(projectId, payload);
            }

            onSuccess?.(saved);
            onOpenChange(false);
        } catch (error: unknown) {
            setError(getErrorMessage(error, "Failed to save unit"));
        } finally {
            setSaving(false);
        }
    };

    // Shared style constants
    const labelClasses = "block text-[11px] font-medium leading-[14px] text-[#414844] mb-1";
    const inputClasses =
        "w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 shadow-none";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-[#f8f9ff] rounded-xl shadow-lg [&>button]:hidden">
                <DialogHeader className="flex flex-row items-start justify-between px-6 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                    <div>
                        <DialogTitle className="text-[24px] leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                            {editing ? "Edit Unit" : "Create Unit"}
                        </DialogTitle>
                        <DialogDescription className="text-sm text-[#414844]">
                            {editing
                                ? "Update this unit of measure."
                                : "Add a new unit of measure for this project."}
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
                        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="unit-name" className={labelClasses}>
                                    Unit Name <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <Input
                                    id="unit-name"
                                    placeholder="Kilogram"
                                    maxLength={150}
                                    value={form.name}
                                    onChange={(e) => setField("name", e.target.value)}
                                    className={inputClasses}
                                />
                            </div>

                            <div>
                                <label htmlFor="unit-symbol" className={labelClasses}>
                                    Symbol <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <Input
                                    id="unit-symbol"
                                    placeholder="kg"
                                    maxLength={20}
                                    value={form.symbol}
                                    onChange={(e) => setField("symbol", e.target.value)}
                                    className={inputClasses}
                                />
                            </div>
                        </div>

                        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="unit-type" className={labelClasses}>
                                    Type
                                </label>
                                <select
                                    id="unit-type"
                                    className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-60"
                                    value={form.type}
                                    onChange={(e) =>
                                        setField("type", e.target.value as UnitOfMeasureType)
                                    }
                                    disabled={editing}
                                >
                                    {UNIT_TYPE_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label htmlFor="unit-conversion-factor" className={labelClasses}>
                                    Conversion Factor <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <Input
                                    id="unit-conversion-factor"
                                    type="number"
                                    min="0.0001"
                                    step="any"
                                    value={form.conversionFactor}
                                    onChange={(e) => setField("conversionFactor", e.target.value)}
                                    className={inputClasses}
                                    disabled={editing}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="unit-description" className={labelClasses}>
                                Description
                            </label>
                            <textarea
                                id="unit-description"
                                placeholder="Optional note about this unit"
                                value={form.description}
                                maxLength={1000}
                                onChange={(e) => setField("description", e.target.value)}
                                rows={3}
                                className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus:outline-none focus:border-[#012d1d] focus:ring-1 focus:ring-[#012d1d] transition-colors resize-none"
                            />
                        </div>

                        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            <div className="flex items-center gap-3 rounded border border-[#c1c8c2] bg-white px-3 py-2 h-10">
                                <Checkbox
                                    id="unit-base"
                                    checked={form.isBaseUnit}
                                    onCheckedChange={(checked) =>
                                        setField("isBaseUnit", checked === true)
                                    }
                                    disabled={editing}
                                />
                                <label htmlFor="unit-base" className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    Base unit
                                </label>
                            </div>
                        </div>

                        {editing ? (
                            <p className="text-[11px] text-[#414844] mt-1 bg-[#f8f9ff] p-2 rounded border border-[#c1c8c2]">
                                Update currently supports name, description, and symbol only. Type,
                                default settings, base-unit flag, and conversion factor are locked by
                                the current API contract.
                            </p>
                        ) : null}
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
                            <span>{saving ? "Saving..." : editing ? "Update Unit" : "Create Unit"}</span>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
