import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";
import type { FormState, SkuState } from "../create";
import type { ProductCategory, UnitOfMeasure } from "@/types/inventory";
import type { ProductTaxRateValue } from "../api";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { CategoryDialog } from "../../categories/category-dialog";
import { UnitDialog } from "../../units/unit-dialog";
import SearchSelect from "@/components/modules/search-select";
import { Textarea } from "@/components/ui/textarea";

interface GeneralStepProps {
    form: FormState;
    categories: ProductCategory[];
    units: UnitOfMeasure[];
    hasMultipleVariants: boolean;
    onAddCategory: (category: ProductCategory) => void;
    onAddUnit: (unit: UnitOfMeasure) => void;
    setSlugTouched: (touched: boolean) => void;
    toSlug: (value: string) => string;
    labelClasses: string;
    inputClasses: string;
    setSkuTouched: (touched: boolean) => void;
    primarySku: SkuState;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setField: (field: keyof FormState, value: any) => void;
    handleNameChange: (value: string) => void;
    handleCategoryChange: (value: string) => void;
    handleDescriptionChange: (value: string) => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    updateSku: (index: number, field: keyof SkuState, value: any) => void;

    setHasMultipleVariants: (value: boolean) => void;
}


const ProductCreateGeneralStep = ({
    form,
    categories,
    units,
    toSlug,
    setSlugTouched,
    primarySku,
    onAddCategory,
    onAddUnit,
    labelClasses,
    inputClasses,
    setSkuTouched,
    hasMultipleVariants,
    setField,
    handleNameChange,
    handleCategoryChange,
    handleDescriptionChange,
    updateSku,
    setHasMultipleVariants,
}: GeneralStepProps) => {
    const [categoryAdd, setCategoryAdd] = useState(false);
    const [unitAdd, setUnitAdd] = useState(false);

    const isDefaultUnit = units.find((u) => u.id === form.unitOfMeasureId)?.isDefault ?? false;

    return (
        <div className="mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-2 p-6">
            {/* CARD 1: GENERAL INFO */}
            <div className="space-y-4">
                <h3 className="font-semibold text-[#0d1c2f] text-base">Product Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-4">
                    <div className="md:col-span-8">
                        <label htmlFor="name" className={labelClasses}>
                            Product Name <span className="text-[#ba1a1a]">*</span>
                        </label>
                        <Input
                            id="name"
                            placeholder="e.g. Premium Coffee Beans"
                            value={form.name}
                            onChange={(e) => handleNameChange(e.target.value)}
                            className={inputClasses}
                        />
                    </div>
                    <div className="md:col-span-4">
                        <label htmlFor="slug" className={labelClasses}>
                            Slug / Handle <span className="text-[#ba1a1a]">*</span>
                        </label>
                        <Input
                            id="slug"
                            placeholder="premium-coffee-beans"
                            value={form.slug}
                            onChange={(e) => {
                                setSlugTouched(true);
                                setField("slug", toSlug(e.target.value));
                            }}
                            className={inputClasses}
                        />
                    </div>

                    <div className="md:col-span-4 flex items-end gap-2">
                        <div className="flex-1">
                            <label htmlFor="category" className={labelClasses}>
                                Category
                            </label>
                            <SearchSelect
                                options={categories.map((c) => ({ value: c.id, label: c.name }))}
                                value={form.categoryId}
                                onSelect={(val) => handleCategoryChange(val)}
                                placeholder="Select category..."
                            />
                        </div>
                        <Button
                            variant="outline"
                            size="icon"
                            className="p-2 rounded h-10 border border-[#c1c8c2] bg-white text-[#414844] hover:bg-[#eff4ff]"
                            onClick={() => setCategoryAdd(true)}
                        >
                            <Plus className="h-4 w-4" />
                        </Button>
                    </div>

                    <div className="md:col-span-4 flex items-end gap-2">
                        <div className="flex-1">
                            <label htmlFor="unit" className={labelClasses}>
                                Unit of Measure
                            </label>
                            <SearchSelect
                                options={units.map((u) => ({
                                    label: `${u.name} (${u.symbol})`,
                                    value: u.id,
                                }))}
                                value={form.unitOfMeasureId}
                                onSelect={(value) => setField("unitOfMeasureId", value)}
                                placeholder="Select..."
                            />
                        </div>
                        <Button
                            variant="outline"
                            size="icon"
                            className="p-2 rounded h-10 border border-[#c1c8c2] bg-white text-[#414844] hover:bg-[#eff4ff]"
                            onClick={() => setUnitAdd(true)}
                        >
                            <Plus className="h-4 w-4" />
                        </Button>
                    </div>
                    <div className="md:col-span-4">
                        <label htmlFor="tax" className={labelClasses}>
                            Tax Rate
                        </label>
                        <select
                            id="tax"
                            className={inputClasses}
                            value={form.taxRate}
                            onChange={(e) =>
                                setField("taxRate", e.target.value as ProductTaxRateValue)
                            }
                        >
                            <option value="STANDARD_TAX">Standard Tax</option>
                            <option value="ZERO_TAX">Zero Tax</option>
                            <option value="NO_TAX">No Tax</option>
                        </select>
                    </div>

                    <div className="md:col-span-12">
                        <label htmlFor="description" className={labelClasses}>
                            Description
                        </label>
                        <Textarea
                            id="description"
                            className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus:outline-none focus:border-[#012d1d] focus:ring-1 focus:ring-[#012d1d] transition-colors resize-none min-h-[80px]"
                            placeholder="Brief internal notes or description..."
                            value={form.description}
                            onChange={(e) => handleDescriptionChange(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* CARD 2: PRICING & SKU */}
            <div className="space-y-4 pt-6 border-t border-[#c1c8c2]">
                <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-[#0d1c2f] text-base">
                        Pricing & Configuration
                    </h3>
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="variants-toggle"
                                checked={hasMultipleVariants}
                                onCheckedChange={(v) => setHasMultipleVariants(Boolean(v))}
                            />
                            <label
                                htmlFor="variants-toggle"
                                className="cursor-pointer text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                                Has multiple variants
                            </label>
                        </div>
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="auto-update"
                                checked={primarySku.autoUpdate}
                                onCheckedChange={(v) => updateSku(0, "autoUpdate", Boolean(v))}
                            />
                            <label
                                htmlFor="auto-update"
                                className="cursor-pointer text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                                Auto Update Prices
                            </label>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-4">
                    <div className="md:col-span-3">
                        <label className={labelClasses}>Selling *</label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={primarySku.sellingPrice}
                            onChange={(e) => updateSku(0, "sellingPrice", e.target.value)}
                            className={inputClasses}
                        />
                    </div>
                    <div className="md:col-span-3">
                        <label className={labelClasses}>Buying</label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={primarySku.buyingPrice}
                            onChange={(e) => updateSku(0, "buyingPrice", e.target.value)}
                            className={inputClasses}
                        />
                    </div>
                    <div className="md:col-span-3">
                        <label className={labelClasses}>Dealer</label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={primarySku.dealerPrice}
                            onChange={(e) => updateSku(0, "dealerPrice", e.target.value)}
                            className={inputClasses}
                        />
                    </div>
                    <div className="md:col-span-3">
                        <label className={labelClasses}>Min Selling</label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={primarySku.minSellingPrice}
                            onChange={(e) => updateSku(0, "minSellingPrice", e.target.value)}
                            className={inputClasses}
                        />
                    </div>

                    <div className="md:col-span-6">
                        <label className={labelClasses}>SKU Code *</label>
                        <Input
                            placeholder="e.g. COFFEE-PREM-250G"
                            value={primarySku.code}
                            onChange={(e) => {
                                setSkuTouched(true);
                                updateSku(0, "code", e.target.value.toUpperCase());
                            }}
                            className={`${inputClasses} font-mono uppercase`}
                        />
                    </div>
                    <div className="md:col-span-6">
                        <label className={labelClasses}>Barcode (UPC/EAN)</label>
                        <Input
                            placeholder="Scan or enter barcode"
                            value={primarySku.barcode}
                            onChange={(e) => updateSku(0, "barcode", e.target.value)}
                            className={`${inputClasses} font-mono`}
                        />
                    </div>
                </div>
            </div>

            {/* CARD 3: INVENTORY TRACKING (Single Variant Only) */}
            {!hasMultipleVariants && (
                <div className="space-y-4 pt-6 border-t border-[#c1c8c2]">
                    <div className="rounded border border-[#c1c8c2] bg-[#f8f9ff] p-4 space-y-4">
                        <div className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="manage-stock"
                                        checked={primarySku.manageStock}
                                        onCheckedChange={(v) => updateSku(0, "manageStock", Boolean(v))}
                                    />
                                    <label
                                        htmlFor="manage-stock"
                                        className="cursor-pointer text-sm font-medium leading-none text-[#0d1c2f]"
                                    >
                                        Track Quantities
                                    </label>
                                </div>
                                {primarySku.manageStock && (
                                    <>
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="has-batches"
                                                checked={primarySku.hasBatches}
                                                onCheckedChange={(v) =>
                                                    updateSku(0, "hasBatches", Boolean(v))
                                                }
                                            />
                                            <label
                                                htmlFor="has-batches"
                                                className="cursor-pointer text-sm font-medium leading-none text-[#0d1c2f]"
                                            >
                                                Track Batches
                                            </label>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="has-instances"
                                                checked={primarySku.hasInstances}
                                                onCheckedChange={(v) =>
                                                    updateSku(0, "hasInstances", Boolean(v))
                                                }
                                                disabled={!isDefaultUnit}
                                            />
                                            <label
                                                htmlFor="has-instances"
                                                className={`text-sm font-medium leading-none ${isDefaultUnit ? "cursor-pointer text-[#0d1c2f]" : "cursor-not-allowed text-slate-400 opacity-70"}`}
                                            >
                                                Track Instances
                                            </label>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <CategoryDialog
                open={categoryAdd}
                onOpenChange={setCategoryAdd}
                onSuccess={(cat) => {
                    onAddCategory(cat);
                }}
            />
            <UnitDialog
                open={unitAdd}
                onOpenChange={setUnitAdd}
                onSuccess={(unit) => {
                    onAddUnit(unit);
                }}
            />
        </div>
    );
};

export default ProductCreateGeneralStep;
