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
import { useProject } from "@/providers/project-provider";
import type { SKU } from "@/types/inventory";
import { updateSKU, type UpdateSKUInput } from "./sku.api";
import { getStockLedgerEntries } from "../transfer/api";
import { AlertCircle, Loader2 } from "lucide-react";

type SKUDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    sku?: SKU;
    onSuccess?: (sku: SKU) => void;
};

const isOlderThanOneWeek = (dateString: string) => {
    const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;
    return new Date().getTime() - new Date(dateString).getTime() > ONE_WEEK;
};

type FormState = {
    name: string;
    description: string;

    buyingPrice: number;
    dealerPrice: number | null;
    sellingPrice: number;
    minSellingPrice: number | null;
    autoUpdate: boolean;

    manageStock: boolean;
    hasBatches: boolean;
    hasInstances: boolean;
    minStockLevel: number;

    isActive: boolean;
};

const EMPTY_FORM: FormState = {
    name: "",
    description: "",
    buyingPrice: 0,
    dealerPrice: null,
    sellingPrice: 0,
    minSellingPrice: null,
    autoUpdate: true,
    manageStock: true,
    hasBatches: false,
    hasInstances: false,
    minStockLevel: 5,
    isActive: true,
};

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

export function SKUDialog({ open, onOpenChange, sku, onSuccess }: SKUDialogProps) {
    const { projectId } = useProject();
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [hasLedgerEntries, setHasLedgerEntries] = useState(false);
    const [isFetchingLedger, setIsFetchingLedger] = useState(false);

    useEffect(() => {
        if (!open || !sku || !projectId) {
            setHasLedgerEntries(false);
            return;
        }

        if (sku.manageStock) {
            setIsFetchingLedger(true);
            getStockLedgerEntries(projectId, { skuId: sku.id, limit: 1 })
                .then((res) => {
                    setHasLedgerEntries(res.pagination.total > 0);
                })
                .catch(console.error)
                .finally(() => setIsFetchingLedger(false));
        }
    }, [open, sku, projectId]);

    useEffect(() => {
        if (!open) {
            return;
        }
        if (!sku) {
            setForm(EMPTY_FORM);
            setError(null);
            return;
        }

        setForm({
            name: sku.name || "",
            description: sku.description || "",
            buyingPrice: sku.buyingPrice,
            dealerPrice: sku.dealerPrice || 0,
            sellingPrice: sku.sellingPrice,
            minSellingPrice: sku.minSellingPrice || 0,
            autoUpdate: sku.autoUpdate,
            manageStock: sku.manageStock ?? true,
            hasBatches: sku.hasBatches ?? false,
            hasInstances: sku.hasInstances ?? false,
            minStockLevel: sku.minStockLevel,
            isActive: sku.isActive,
        });

        setError(null);
    }, [open, sku]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleSubmit = async () => {
        if (!projectId) {
            setError("Missing project context");
            return;
        }
        if (!sku) {
            setError("Missing SKU data");
            return;
        }

        if (!form.name.trim()) {
            setError("Name is required");
            return;
        }

        try {
            setSaving(true);
            setError(null);

            const payload: UpdateSKUInput = {
                name: form.name.trim(),
                description: form.description.trim() || null,
                buyingPrice: form.buyingPrice,
                dealerPrice: form.dealerPrice,
                sellingPrice: form.sellingPrice,
                minSellingPrice: form.minSellingPrice,
                autoUpdate: form.autoUpdate,
                manageStock: form.manageStock,
                hasBatches: form.hasBatches,
                hasInstances: form.hasInstances,
                minStockLevel: form.minStockLevel,
                isActive: form.isActive,
            };

            const saved = await updateSKU(projectId, sku.id, payload);

            onSuccess?.(saved);
            onOpenChange(false);
        } catch (error: unknown) {
            setError(getErrorMessage(error, "Failed to save product"));
        } finally {
            setSaving(false);
        }
    };
    if (!sku) {
        return null;
    }

    const cannotTurnOff =
        sku.manageStock &&
        (hasLedgerEntries || (sku.createdAt && isOlderThanOneWeek(sku.createdAt))) || false;

    const labelClasses = "block text-[11px] font-medium leading-[14px] text-[#414844] mb-1";
    const inputClasses =
        "w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 shadow-none";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-[#f8f9ff] rounded-xl shadow-lg [&>button]:hidden">
                <DialogHeader className="flex flex-row items-start justify-between px-6 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                    <div>
                        <DialogTitle className="text-[24px] leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                            Edit SKU
                        </DialogTitle>
                        <DialogDescription className="text-sm text-[#414844]">
                            Update editable fields for this inventory SKU.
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
                                    SKU Code
                                </label>
                                <Input id="code" value={sku.code || ""} disabled className={inputClasses} />
                            </div>
                            <div>
                                <label htmlFor="name" className={labelClasses}>
                                    SKU Name <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <Input
                                    id="name"
                                    value={form.name}
                                    onChange={(e) => setField("name", e.target.value)}
                                    className={inputClasses}
                                />
                            </div>
                        </div>

                        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="buyingPrice" className={labelClasses}>
                                    Buying Price
                                </label>
                                <Input
                                    id="buyingPrice"
                                    type="number"
                                    min={0}
                                    step={0.01}
                                    value={form.buyingPrice}
                                    onChange={(e) =>
                                        setField("buyingPrice", parseFloat(e.target.value) || 0)
                                    }
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label htmlFor="dealerPrice" className={labelClasses}>
                                    Dealer Price
                                </label>
                                <Input
                                    id="dealerPrice"
                                    type="number"
                                    min={0}
                                    step={0.01}
                                    value={form.dealerPrice ?? ""}
                                    onChange={(e) =>
                                        setField(
                                            "dealerPrice",
                                            e.target.value ? parseFloat(e.target.value) : null,
                                        )
                                    }
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label htmlFor="sellingPrice" className={labelClasses}>
                                    Selling Price
                                </label>
                                <Input
                                    id="sellingPrice"
                                    type="number"
                                    min={0}
                                    step={0.01}
                                    value={form.sellingPrice}
                                    onChange={(e) =>
                                        setField("sellingPrice", parseFloat(e.target.value) || 0)
                                    }
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label htmlFor="minSellingPrice" className={labelClasses}>
                                    Minimum Selling Price
                                </label>
                                <Input
                                    id="minSellingPrice"
                                    type="number"
                                    min={0}
                                    step={0.01}
                                    value={form.minSellingPrice ?? ""}
                                    onChange={(e) =>
                                        setField(
                                            "minSellingPrice",
                                            e.target.value ? parseFloat(e.target.value) : null,
                                        )
                                    }
                                    className={inputClasses}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="description" className={labelClasses}>
                                Description
                            </label>
                            <textarea
                                id="description"
                                value={form.description}
                                onChange={(e) => setField("description", e.target.value)}
                                rows={3}
                                className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus:outline-none focus:border-[#012d1d] focus:ring-1 focus:ring-[#012d1d] transition-colors resize-none"
                            />
                        </div>

                        <div className="rounded border border-[#c1c8c2] bg-[#f8f9ff] p-4 space-y-4">
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-wrap items-center gap-4">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="isActive"
                                            checked={form.isActive}
                                            onCheckedChange={(v) => setField("isActive", Boolean(v))}
                                        />
                                        <label
                                            htmlFor="isActive"
                                            className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                        >
                                            Active product
                                        </label>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="autoUpdate"
                                            checked={form.autoUpdate}
                                            onCheckedChange={(v) => setField("autoUpdate", Boolean(v))}
                                        />
                                        <label
                                            htmlFor="autoUpdate"
                                            className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                        >
                                            Auto Update Prices
                                        </label>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-3">
                                    <div className="flex flex-wrap items-center gap-4">
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="manageStock"
                                                checked={form.manageStock}
                                                onCheckedChange={(v) => {
                                                    const checked = Boolean(v);
                                                    setField("manageStock", checked);
                                                    if (!checked) {
                                                        setForm((prev) => ({
                                                            ...prev,
                                                            hasBatches: false,
                                                            hasInstances: false,
                                                        }));
                                                    }
                                                }}
                                                disabled={isFetchingLedger || cannotTurnOff}
                                            />
                                            <div className="grid gap-1.5 leading-none">
                                                <label
                                                    htmlFor="manageStock"
                                                    className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                                >
                                                    Manage Stock
                                                </label>
                                            </div>
                                        </div>
                                        {form.manageStock && (
                                            <>
                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        id="hasBatches"
                                                        checked={form.hasBatches}
                                                        onCheckedChange={(v) =>
                                                            setField("hasBatches", Boolean(v))
                                                        }
                                                        disabled={isFetchingLedger || hasLedgerEntries}
                                                    />
                                                    <label
                                                        htmlFor="hasBatches"
                                                        className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                                    >
                                                        Track Batches
                                                    </label>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        id="hasInstances"
                                                        checked={form.hasInstances}
                                                        onCheckedChange={(v) =>
                                                            setField("hasInstances", Boolean(v))
                                                        }
                                                        disabled={isFetchingLedger || hasLedgerEntries}
                                                    />
                                                    <label
                                                        htmlFor="hasInstances"
                                                        className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                                    >
                                                        Track Instances
                                                    </label>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                    {(cannotTurnOff || (form.manageStock && hasLedgerEntries)) && (
                                        <div className="text-xs text-[#93000a] mt-1">
                                            {cannotTurnOff
                                                ? "Cannot disable inventory tracking for SKUs with existing stock ledger entries."
                                                : "Cannot change batch or instance tracking because stock ledger entries exist."}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {form.manageStock && (
                                <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 pt-4 border-t border-[#c1c8c2]">
                                    <div>
                                        <label htmlFor="minStockLevel" className={labelClasses}>
                                            Minimum Stock Level
                                        </label>
                                        <Input
                                            id="minStockLevel"
                                            type="number"
                                            min={0}
                                            step={1}
                                            value={form.minStockLevel}
                                            onChange={(e) =>
                                                setField("minStockLevel", parseInt(e.target.value) || 0)
                                            }
                                            className={inputClasses}
                                        />
                                    </div>
                                </div>
                            )}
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
                            <span>Update SKU</span>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
