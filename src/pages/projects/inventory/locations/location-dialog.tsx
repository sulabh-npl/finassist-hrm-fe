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
import { useProject } from "@/providers/project-provider";
import type { Location } from "@/types/inventory";
import {
    createLocation,
    updateLocation,
    type CreateLocationInput,
    type UpdateLocationInput,
} from "./api";

type LocationDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    location?: Location;
    onSuccess?: (location: Location) => void;
};

type FormState = {
    name: string;
    description: string;
};

const EMPTY_FORM: FormState = {
    name: "",
    description: "",
};

export function LocationDialog({ open, onOpenChange, location, onSuccess }: LocationDialogProps) {
    const { projectId } = useProject();
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const editing = Boolean(location?.id);

    useEffect(() => {
        if (!open) {
            return;
        }

        if (location) {
            setForm({
                name: location.name || "",
                description: location.description || "",
            });
        } else {
            setForm(EMPTY_FORM);
        }

        setError(null);
    }, [open, location]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleSubmit = async () => {
        if (!projectId) {
            setError("Missing project context");
            return;
        }

        if (!form.name.trim()) {
            setError("Location name is required");
            return;
        }

        try {
            setSaving(true);
            setError(null);

            let saved: Location;

            if (editing && location) {
                const payload: UpdateLocationInput = {
                    name: form.name.trim(),
                    description: form.description.trim() || null,
                };
                saved = await updateLocation(projectId, location.id, payload);
            } else {
                const payload: CreateLocationInput = {
                    name: form.name.trim(),
                    description: form.description.trim() || null,
                };
                saved = await createLocation(projectId, payload);
            }

            onSuccess?.(saved);
            onOpenChange(false);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to save location");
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
            <DialogContent className="sm:max-w-lg w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-[#f8f9ff] rounded-xl shadow-lg [&>button]:hidden">
                <DialogHeader className="flex flex-row items-start justify-between px-6 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                    <div>
                        <DialogTitle className="text-[24px] leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                            {editing ? "Update Location" : "Create Location"}
                        </DialogTitle>
                        <DialogDescription className="text-sm text-[#414844]">
                            {editing
                                ? "Update this inventory location."
                                : "Add a new stock location for this project."}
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
                            <label htmlFor="location-name" className={labelClasses}>
                                Location Name <span className="text-[#ba1a1a]">*</span>
                            </label>
                            <Input
                                id="location-name"
                                placeholder="e.g. Main Warehouse"
                                value={form.name}
                                onChange={(e) => setField("name", e.target.value)}
                                className={inputClasses}
                            />
                        </div>

                        <div>
                            <label htmlFor="location-description" className={labelClasses}>
                                Description
                            </label>
                            <textarea
                                id="location-description"
                                placeholder="Optional description of this location"
                                value={form.description}
                                onChange={(e) => setField("description", e.target.value)}
                                rows={3}
                                className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus:outline-none focus:border-[#012d1d] focus:ring-1 focus:ring-[#012d1d] transition-colors resize-none"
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
                            <span>{saving ? "Saving..." : editing ? "Update Location" : "Create Location"}</span>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
