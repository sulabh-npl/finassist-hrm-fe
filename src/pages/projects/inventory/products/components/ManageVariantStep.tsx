import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Package, Plus, Trash2 } from "lucide-react";
import type { FormState } from "../create";

interface ManageVariantStepProps {
    form: FormState;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    updateSku: (index: number, field: keyof FormState["skus"][number], value: any) => void;

    addNewVariant: () => void;
    removeVariant: (index: number) => void;
    isDefaultUnit: boolean;
    labelClasses: string;
    inputClasses: string;
}

const ManageVariantStep = ({
    form,
    updateSku,
    addNewVariant,
    removeVariant,
    isDefaultUnit,
    labelClasses,
    inputClasses,
}: ManageVariantStepProps) => {
    return (
        <div className="p-6 space-y-6 animate-in fade-in slide-in-from-right-2">
            <div className="flex items-center justify-between border-b border-[#c1c8c2] pb-4">
                <div>
                    <h2 className="text-base font-semibold text-[#0d1c2f] flex items-center gap-2">
                        <Package className="h-5 w-5 text-[#1b4332]" /> Product Variants
                    </h2>
                    <p className="text-sm text-[#414844] mt-1">
                        Add details for each size, color, or version.
                    </p>
                </div>
                <Button
                    onClick={addNewVariant}
                    size="sm"
                    className="bg-[#eff4ff] text-[#1b4332] hover:bg-[#e0edff] border-[#c1c8c2]"
                >
                    <Plus className="h-4 w-4 mr-1.5" /> Add Variant
                </Button>
            </div>

            <div className="space-y-4">
                {form.skus.map((sku, index) => (
                    <div
                        key={sku.code}
                        className="rounded-xl border border-[#c1c8c2] bg-white shadow-sm transition-all focus-within:border-[#012d1d] focus-within:ring-1 focus-within:ring-[#012d1d]"
                    >
                        {/* Variant Header Row */}
                        <div className="flex items-center justify-between gap-4 bg-[#f8f9ff] px-4 py-3 border-b border-[#c1c8c2] rounded-t-xl">
                            <div className="flex-1 min-w-0 flex items-center gap-3">
                                <span className="flex-shrink-0 flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-[#414844]">
                                    {index + 1}
                                </span>
                                <Input
                                    value={sku.name}
                                    onChange={(e) => updateSku(index, "name", e.target.value)}
                                    placeholder="Variant Name (e.g. Red / Large)"
                                    className="max-w-[300px] h-8 bg-white border border-[#c1c8c2] rounded px-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] font-medium"
                                />
                            </div>
                            {form.skus.length > 1 && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeVariant(index)}
                                    className="h-8 w-8 text-[#414844] hover:text-[#93000a] hover:bg-[#ffdad6] flex-shrink-0"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </div>

                        {/* Variant Compact Fields */}
                        <div className="p-4 space-y-4">
                            <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2 md:grid-cols-6">
                                <div>
                                    <label className={labelClasses}>SKU Code</label>
                                    <Input
                                        value={sku.code}
                                        onChange={(e) => updateSku(index, "code", e.target.value)}
                                        className={`${inputClasses} font-mono`}
                                    />
                                </div>
                                <div>
                                    <label className={labelClasses}>Barcode</label>
                                    <Input
                                        value={sku.barcode}
                                        onChange={(e) => updateSku(index, "barcode", e.target.value)}
                                        className={`${inputClasses} font-mono`}
                                    />
                                </div>
                                <div>
                                    <label className={`${labelClasses} text-[#1b4332]`}>Selling Price</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={sku.sellingPrice}
                                        onChange={(e) => updateSku(index, "sellingPrice", e.target.value)}
                                        className={`${inputClasses} border-[#1b4332]`}
                                    />
                                </div>
                                <div>
                                    <label className={labelClasses}>Buying Price</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={sku.buyingPrice}
                                        onChange={(e) => updateSku(index, "buyingPrice", e.target.value)}
                                        className={inputClasses}
                                    />
                                </div>
                                <div>
                                    <label className={labelClasses}>Dealer Price</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={sku.dealerPrice}
                                        onChange={(e) => updateSku(index, "dealerPrice", e.target.value)}
                                        className={inputClasses}
                                    />
                                </div>
                                <div>
                                    <label className={labelClasses}>Min Selling Price</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={sku.minSellingPrice}
                                        onChange={(e) => updateSku(index, "minSellingPrice", e.target.value)}
                                        className={inputClasses}
                                    />
                                </div>
                            </div>

                            {/* Stock Locations for this Variant */}
                            <div className="border-t border-[#c1c8c2] pt-4">
                                <div className="flex flex-wrap items-center gap-4">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id={`manage-stock-${index}`}
                                            checked={sku.manageStock}
                                            onCheckedChange={(v) => updateSku(index, "manageStock", Boolean(v))}
                                        />
                                        <label
                                            htmlFor={`manage-stock-${index}`}
                                            className="text-sm font-medium leading-none text-[#0d1c2f] cursor-pointer"
                                        >
                                            Track stock for this variant
                                        </label>
                                    </div>
                                    {sku.manageStock && (
                                        <>
                                            <div className="flex items-center gap-2">
                                                <Checkbox
                                                    id={`has-batches-${index}`}
                                                    checked={sku.hasBatches}
                                                    onCheckedChange={(v) => updateSku(index, "hasBatches", Boolean(v))}
                                                />
                                                <label
                                                    htmlFor={`has-batches-${index}`}
                                                    className="text-sm font-medium leading-none text-[#0d1c2f] cursor-pointer"
                                                >
                                                    Has Batches
                                                </label>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <Checkbox
                                                    id={`has-serials-${index}`}
                                                    checked={sku.hasInstances}
                                                    onCheckedChange={(v) => updateSku(index, "hasInstances", Boolean(v))}
                                                    disabled={!isDefaultUnit}
                                                />
                                                <label
                                                    htmlFor={`has-serials-${index}`}
                                                    className={`text-sm font-medium leading-none ${isDefaultUnit ? "text-[#0d1c2f] cursor-pointer" : "text-slate-400 cursor-not-allowed"}`}
                                                >
                                                    Has Instances
                                                </label>
                                            </div>
                                        </>
                                    )}

                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id={`auto-update-${index}`}
                                            checked={sku.autoUpdate}
                                            onCheckedChange={(v) => updateSku(index, "autoUpdate", Boolean(v))}
                                        />
                                        <label
                                            htmlFor={`auto-update-${index}`}
                                            className="text-sm font-medium leading-none text-[#0d1c2f] cursor-pointer"
                                        >
                                            Auto Update Price
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ManageVariantStep;
