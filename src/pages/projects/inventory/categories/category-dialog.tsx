import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { useProject } from "@/providers/project-provider";
import type { ProductCategory } from "@/types/inventory";
import {
    createCategory,
    updateCategory,
    type CreateCategoryInput,
    type UpdateCategoryInput,
} from "../products/api";

type CategoryDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    category?: ProductCategory;
    onSuccess?: (category: ProductCategory) => void;
};

type FormState = {
    name: string;
    description: string;
    tags: string;
};

const EMPTY_FORM: FormState = {
    name: "",
    description: "",
    tags: "",
};

const parseTags = (value: string): string[] =>
    value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

export function CategoryDialog({ open, onOpenChange, category, onSuccess }: CategoryDialogProps) {
    const { projectId } = useProject();
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const editing = Boolean(category?.id);

    useEffect(() => {
        if (!open) {
            return;
        }

        if (category) {
            setForm({
                name: category.name || "",
                description: category.description || "",
                tags: (category.tags || []).join(", "),
            });
        } else {
            setForm(EMPTY_FORM);
        }

        setError(null);
    }, [open, category]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleSubmit = async () => {
        if (!projectId) {
            setError("Missing project context");
            return;
        }

        if (!form.name.trim()) {
            setError("Category name is required");
            return;
        }

        try {
            setSaving(true);
            setError(null);

            let saved: ProductCategory;

            if (editing && category) {
                const payload: UpdateCategoryInput = {
                    name: form.name.trim(),
                    description: form.description.trim() || null,
                    tags: parseTags(form.tags),
                };
                saved = await updateCategory(projectId, category.id, payload);
            } else {
                const payload: CreateCategoryInput = {
                    name: form.name.trim(),
                    description: form.description.trim() || null,
                    tags: parseTags(form.tags),
                };
                saved = await createCategory(projectId, payload);
            }

            onSuccess?.(saved);
            onOpenChange(false);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to save category");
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
            {/* 
              Managed Overflow & Borders: 
              p-0 and gap-0 strip shadcn's default padding. 
              max-h-[90vh] and flex-col handle overflow perfectly.
              [&>button]:hidden removes the default floating close button to use our custom header. 
            */}
            <DialogContent className="sm:max-w-xl w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-[#f8f9ff] rounded-xl shadow-lg [&>button]:hidden">

                {/* Header Section */}
                <DialogHeader className="flex flex-row items-start justify-between px-6 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                    <div>
                        <DialogTitle className="text-[24px] leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                            {editing ? "Edit Category" : "Create Category"}
                        </DialogTitle>
                        <DialogDescription className="text-sm text-[#414844]">
                            {editing
                                ? "Update this product category."
                                : "Add a new category for inventory products."}
                        </DialogDescription>
                    </div>
                </DialogHeader>

                {/* Form & Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {error && (
                        <div className="rounded border border-[#ba1a1a] bg-[#ffdad6] p-3 text-sm text-[#93000a]">
                            {error}
                        </div>
                    )}

                    <div className="grid gap-x-6 gap-y-4">
                        {/* Name Field */}
                        <div>
                            <label htmlFor="category-name" className={labelClasses}>
                                Category Name <span className="text-[#ba1a1a]">*</span>
                            </label>
                            <Input
                                id="category-name"
                                placeholder="e.g. Electronics, Clothing"
                                value={form.name}
                                onChange={(e) => setField("name", e.target.value)}
                                className={inputClasses}
                            />
                        </div>

                        {/* Description Field */}
                        <div>
                            <label htmlFor="category-description" className={labelClasses}>
                                Description
                            </label>
                            <textarea
                                id="category-description"
                                rows={3}
                                placeholder="Optional description of what belongs in this category..."
                                value={form.description}
                                onChange={(e) => setField("description", e.target.value)}
                                className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus:outline-none focus:border-[#012d1d] focus:ring-1 focus:ring-[#012d1d] transition-colors resize-none"
                            />
                        </div>

                        {/* Tags Field */}
                        <div>
                            <label htmlFor="category-tags" className={labelClasses}>
                                Tags
                            </label>
                            <Input
                                id="category-tags"
                                placeholder="e.g. seasonal, fragile, raw-material"
                                value={form.tags}
                                onChange={(e) => setField("tags", e.target.value)}
                                className={inputClasses}
                            />
                            <p className="text-[11px] text-[#414844] mt-1">
                                Separate multiple tags using commas.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer / Actions */}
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
                            <span>{saving ? "Saving..." : editing ? "Update Category" : "Create Category"}</span>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}