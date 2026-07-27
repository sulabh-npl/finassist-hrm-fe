import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProductCategory } from "@/types/inventory";
import { updateCategoryRates, type UpdateCategoryRatesInput } from "../products/api";

interface CategoryRatesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    category?: ProductCategory;
    projectId?: string;
    onSuccess: (updatedCategory: ProductCategory) => void;
}

export function CategoryRatesDialog({
    open,
    onOpenChange,
    category,
    projectId,
    onSuccess,
}: CategoryRatesDialogProps) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [minSellingPrice, setMinSellingPrice] = useState<number | null>(null);
    const [sellingPrice, setSellingPrice] = useState<number | null>(null);
    const [dealerPrice, setDealerPrice] = useState<number | null>(null);

    useEffect(() => {
        if (open && category) {
            setMinSellingPrice(category.lastUpdatedMinSellingPrice);
            setSellingPrice(category.lastUpdatedSellingPrice);
            setDealerPrice(category.lastUpdatedDealerPrice);
            setError(null);
        } else if (!open) {
            setMinSellingPrice(null);
            setSellingPrice(null);
            setDealerPrice(null);
        }
    }, [open, category]);

    const handleOpenChange = (newOpen: boolean) => {
        if (newOpen && category) {
            setMinSellingPrice(category.lastUpdatedMinSellingPrice);
            setSellingPrice(category.lastUpdatedSellingPrice);
            setDealerPrice(category.lastUpdatedDealerPrice);
            setError(null);
        } else if (!newOpen) {
            setMinSellingPrice(null);
            setSellingPrice(null);
            setDealerPrice(null);
        }
        onOpenChange(newOpen);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!projectId || !category) {
            setError("Missing required information");
            return;
        }

        // Validate at least one field is provided
        if (!minSellingPrice && !sellingPrice && !dealerPrice) {
            setError("Please enter at least one price");
            return;
        }

        // Validate all fields are non-negative
        const prices = [minSellingPrice, sellingPrice, dealerPrice];
        for (const price of prices) {
            if (price && Number(price) < 0) {
                setError("Prices cannot be negative");
                return;
            }
        }

        try {
            setLoading(true);
            setError(null);

            const payload: UpdateCategoryRatesInput = {};

            if (minSellingPrice) {
                payload.lastUpdatedMinSellingPrice = Number(minSellingPrice);
            }
            if (sellingPrice) {
                payload.lastUpdatedSellingPrice = Number(sellingPrice);
            }
            if (dealerPrice) {
                payload.lastUpdatedDealerPrice = Number(dealerPrice);
            }

            const updatedCategory = await updateCategoryRates(projectId, category.id, payload);

            onOpenChange(false);
            onSuccess(updatedCategory);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to update category rates");
        } finally {
            setLoading(false);
        }
    };

    // Shared style constants
    const labelClasses = "block text-[11px] font-medium leading-[14px] text-[#414844] mb-1";
    const inputClasses =
        "w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 shadow-none";

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            {/* 
              Managed Overflow & Borders: 
              p-0 and gap-0 strip shadcn's default padding. 
              max-h-[90vh] and flex-col handle overflow perfectly.
              [&>button]:hidden removes the default floating close button to use our custom header. 
            */}
            <DialogContent className="sm:max-w-md w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-[#f8f9ff] rounded-xl shadow-lg [&>button]:hidden">

                {/* Header Section */}
                <DialogHeader className="flex flex-row items-start justify-between px-6 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                    <div>
                        <DialogTitle className="text-[24px] leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                            Update Category Rates
                        </DialogTitle>
                        <DialogDescription className="text-sm text-[#414844]">
                            Update pricing rates for{" "}
                            <span className="font-medium text-[#0d1c2f]">{category?.name}</span> (in percentage)
                        </DialogDescription>
                    </div>

                </DialogHeader>

                {/* Form & Scrollable Body */}
                <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-6 space-y-5">

                        {error && (
                            <div className="rounded border border-[#ba1a1a] bg-[#ffdad6] p-3 text-sm text-[#93000a]">
                                {error}
                            </div>
                        )}

                        <div className="space-y-4">
                            {/* Selling Price */}
                            <div>
                                <label htmlFor="selling-price" className={labelClasses}>
                                    Selling Price
                                </label>
                                <Input
                                    id="selling-price"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={sellingPrice || ""}
                                    onChange={(e) =>
                                        setSellingPrice(e.target.value ? Number(e.target.value) : null)
                                    }
                                    disabled={loading}
                                    className={inputClasses}
                                />
                            </div>

                            {/* Minimum Selling Price */}
                            <div>
                                <label htmlFor="min-selling-price" className={labelClasses}>
                                    Minimum Selling Price
                                </label>
                                <Input
                                    id="min-selling-price"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={minSellingPrice || ""}
                                    onChange={(e) =>
                                        setMinSellingPrice(e.target.value ? Number(e.target.value) : null)
                                    }
                                    disabled={loading}
                                    className={inputClasses}
                                />
                            </div>

                            {/* Dealer Price */}
                            <div>
                                <label htmlFor="dealer-price" className={labelClasses}>
                                    Dealer Price
                                </label>
                                <Input
                                    id="dealer-price"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={dealerPrice || ""}
                                    onChange={(e) =>
                                        setDealerPrice(e.target.value ? Number(e.target.value) : null)
                                    }
                                    disabled={loading}
                                    className={inputClasses}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Footer / Actions */}
                    <div className="p-6 border-t border-[#c1c8c2] bg-white flex flex-col md:flex-row items-center justify-end gap-3 m-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleOpenChange(false)}
                            disabled={loading}
                            className="px-4 py-2 text-[12px] font-semibold text-[#414844] bg-transparent border border-[#c1c8c2] rounded hover:bg-[#eff4ff] transition-colors w-full md:w-auto h-10 shadow-none"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 text-[12px] font-semibold text-white bg-[#1b4332] rounded hover:bg-[#1b4332]/90 transition-opacity flex items-center justify-center gap-2 w-full md:w-auto h-10 border-none shadow-sm"
                        >
                            {loading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <span>Update Rates</span>
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}