import { useEffect, useState } from "react";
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { AlertCircle, Loader2 } from "lucide-react";
import { useProject } from "@/providers/project-provider";
import type { Product } from "@/types/inventory";
import { updateProduct, type ProductTaxRateValue, type UpdateProductInput } from "./api";
import { ProductImageUploader } from "./components/product-image-uploader";

type ProductDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: Product;
    onSuccess?: (product: Product) => void;
};

type FormState = {
    name: string;
    description: string;
    taxRate: ProductTaxRateValue;
    hsCode: string;
    unitOfMeasureId: string;
    isActive: boolean;
    tags: string;
    imageUrls: string[];
};

const EMPTY_FORM: FormState = {
    name: "",
    description: "",
    hsCode: "",
    taxRate: "STANDARD_TAX",
    unitOfMeasureId: "",
    isActive: true,
    tags: "",
    imageUrls: [],
};

export function ProductDialog({ open, onOpenChange, product, onSuccess }: ProductDialogProps) {
    const { projectId } = useProject();
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (open) {
            setForm({
                name: product.name || "",
                description: product.description || "",
                taxRate: product.taxRate,
                unitOfMeasureId: product.unitOfMeasureId || "",
                isActive: product.isActive,
                tags: (product.tags || []).join(", "),
                hsCode: product.hsCode || "",
                imageUrls: product.imageUrls || [],
            });
            setError(null);
        }
    }, [open, product]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleSubmit = async () => {
        if (!projectId) return setError("Missing project context");
        if (!form.name.trim()) return setError("Product name is required");

        try {
            setSaving(true);
            setError(null);

            const payload: UpdateProductInput = {
                name: form.name.trim(),
                description: form.description.trim() || null,
                taxRate: form.taxRate,
                isActive: form.isActive,
                hsCode: form.hsCode.trim() || null,
                imageUrls: form.imageUrls,
                tags: form.tags
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
            };

            const saved = await updateProduct(projectId, product.id, payload);
            onSuccess?.(saved);
            onOpenChange(false);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to save product changes");
        } finally {
            setSaving(false);
        }
    };

    const labelClasses = "block text-[11px] font-medium leading-[14px] text-[#414844] mb-1";
    const inputClasses =
        "w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 shadow-none";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-[#f8f9ff] rounded-xl shadow-lg [&>button]:hidden">
                <DialogHeader className="flex flex-row items-start justify-between px-6 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                    <div>
                        <DialogTitle className="text-[24px] leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                            Edit Product
                        </DialogTitle>
                        <DialogDescription className="text-sm text-[#414844]">
                            Modify the core details and visibility of this item.
                        </DialogDescription>
                    </div>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {error && (
                        <div className="rounded border border-[#ba1a1a] bg-[#ffdad6] p-3 text-sm text-[#93000a] flex items-center gap-2">
                            <AlertCircle className="h-4 w-4" />
                            {error}
                        </div>
                    )}

                    <div className="grid gap-x-6 gap-y-4">
                        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="code" className={labelClasses}>
                                    Product Code
                                </label>
                                <Input
                                    id="code"
                                    value={product.code || ""}
                                    disabled
                                    className={inputClasses}
                                />
                            </div>

                            <div>
                                <label htmlFor="name" className={labelClasses}>
                                    Product Name <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <Input
                                    id="name"
                                    placeholder="Enter product name"
                                    value={form.name}
                                    onChange={(e) => setField("name", e.target.value)}
                                    className={inputClasses}
                                />
                            </div>
                        </div>

                        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-3">
                            <div>
                                <label htmlFor="hsCode" className={labelClasses}>
                                    HS Code
                                </label>
                                <Input
                                    id="hsCode"
                                    placeholder="Enter HS code"
                                    value={form.hsCode}
                                    onChange={(e) => setField("hsCode", e.target.value)}
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label htmlFor="taxRate" className={labelClasses}>
                                    Tax Configuration
                                </label>
                                <Select
                                    value={form.taxRate}
                                    onValueChange={(val) =>
                                        setField("taxRate", val as ProductTaxRateValue)
                                    }
                                >
                                    <SelectTrigger id="taxRate" className={inputClasses}>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="STANDARD_TAX">Standard Tax</SelectItem>
                                        <SelectItem value="ZERO_TAX">Zero Tax</SelectItem>
                                        <SelectItem value="NO_TAX">No Tax</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <label htmlFor="tags" className={labelClasses}>
                                    Tags
                                </label>
                                <Input
                                    id="tags"
                                    placeholder="electronics, inventory, mobile"
                                    value={form.tags}
                                    onChange={(e) => setField("tags", e.target.value)}
                                    className={inputClasses}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="description" className={labelClasses}>
                                Public Description
                            </label>
                            <textarea
                                id="description"
                                placeholder="Describe the product features..."
                                value={form.description}
                                onChange={(e) => setField("description", e.target.value)}
                                rows={3}
                                className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus:outline-none focus:border-[#012d1d] focus:ring-1 focus:ring-[#012d1d] transition-colors resize-none"
                            />
                        </div>

                        <div>
                            <label className={labelClasses}>Product Images</label>
                            <ProductImageUploader
                                value={form.imageUrls}
                                onChange={(urls) => setField("imageUrls", urls)}
                            />
                        </div>

                        <div className="rounded border border-[#c1c8c2] bg-[#f8f9ff] p-4">
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="isActive"
                                    checked={form.isActive}
                                    onCheckedChange={(v) => setField("isActive", !!v)}
                                />
                                <label
                                    htmlFor="isActive"
                                    className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                >
                                    Active Status
                                </label>
                            </div>
                            <p className="text-[11px] text-[#414844] mt-1 pl-6">
                                When disabled, this product will be hidden from search results and catalogs.
                            </p>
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
                            <span>Update Product</span>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
