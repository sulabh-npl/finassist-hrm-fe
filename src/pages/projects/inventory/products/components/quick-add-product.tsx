import { useEffect, useState } from "react";
import { useProject } from "@/providers/project-provider";
import type {
    Product,
    ProductCategory,
    ProductValuationMethod,
    StockTrackingMethod,
    UnitOfMeasure,
} from "@/types/inventory";
import {
    createProduct,
    getAllCategories,
    getProducts,
    type CreateProductInput,
    type ProductTaxRateValue,
} from "../api";
import { getUnits } from "../../units/api";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { AlertCircle, Loader2, Plus } from "lucide-react";
import { CategoryDialog } from "../../categories/category-dialog";
import SearchSelect from "@/components/modules/search-select";

export type FormState = {
    name: string;
    description: string;
    hsCode: string;
    categoryId: string;
    taxRate: ProductTaxRateValue;
    unitOfMeasureId: string;
    tags: string;
    buyingPrice: number;
    sellingPrice: number;
    manageStock: boolean;
    hasBatches: boolean;
    hasInstances: boolean;
    autoUpdate: boolean;
    stockTrackingMethod: StockTrackingMethod;
    valuationMethod: ProductValuationMethod;
};

interface QuickAddProductProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    onSuccess: (product: Product) => void;
    categories?: ProductCategory[];
    units?: UnitOfMeasure[];
}

const EMPTY_FORM: FormState = {
    name: "",
    description: "",
    categoryId: "",
    hsCode: "",
    taxRate: "STANDARD_TAX",
    unitOfMeasureId: "",
    tags: "",
    buyingPrice: 100,
    sellingPrice: 150,
    manageStock: true,
    hasBatches: false,
    hasInstances: false,
    autoUpdate: true,
    stockTrackingMethod: "LOCATION",
    valuationMethod: "FIFO",
};

const parseTags = (value: string): string[] =>
    value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

const randomToken = (length = 6): string => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const bytes = new Uint8Array(length);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
        crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
};

const toSlug = (value: string): string =>
    value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

const toNamePrefix = (value: string): string =>
    value
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 4)
        .padEnd(4, "X");

const createSku = (name: string): string => `SKU-${toNamePrefix(name)}-${randomToken(6)}`;
const createBarcode = (name: string): string => `BC-${toNamePrefix(name)}-${randomToken(8)}`;
const createSlug = (name: string): string =>
    `${toSlug(name) || "product"}-${randomToken(5).toLowerCase()}`;

const getErrorMessage = (error: unknown, fallback: string) => {
    if (typeof error === "object" && error !== null && "response" in error) {
        const response = (error as { response?: { data?: { message?: unknown } } }).response;
        if (typeof response?.data?.message === "string") return response.data.message;
    }
    return fallback;
};

export const QuickAddProduct: React.FC<QuickAddProductProps> = ({
    isOpen,
    setIsOpen,
    onSuccess,
    categories: initCategories,
    units: initUnits,
}) => {
    const { projectId } = useProject();

    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [categories, setCategories] = useState<ProductCategory[]>([]);
    const [units, setUnits] = useState<UnitOfMeasure[]>([]);
    const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [duplicateNameWarning, setDuplicateNameWarning] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        const load = async () => {
            try {
                setLoading(true);
                setError(null);

                // Use provided props or fetch from API
                let allCategories = initCategories;
                let allUnits = initUnits;

                if (!allCategories || !allUnits) {
                    if (!projectId) {
                        setError("Missing project context");
                        return;
                    }

                    const results = await Promise.all([
                        allCategories
                            ? Promise.resolve(allCategories)
                            : getAllCategories(projectId),
                        allUnits ? Promise.resolve(allUnits) : getUnits(projectId),
                    ]);

                    allCategories = results[0];
                    allUnits = results[1];
                }

                setCategories(allCategories);
                setUnits(allUnits);
                const defaultCategoryId = allCategories[0]?.id ?? "";
                const defaultUnitId =
                    allUnits.find((unit) => unit.isDefault)?.id ?? allUnits[0]?.id ?? "";
                setForm({
                    ...EMPTY_FORM,
                    categoryId: defaultCategoryId,
                    unitOfMeasureId: defaultUnitId,
                });
            } catch {
                setError("Failed to load quick add configuration.");
            } finally {
                setLoading(false);
            }
        };

        void load();
    }, [isOpen, projectId, initCategories, initUnits]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const isDefaultUnit = units.find((u) => u.id === form.unitOfMeasureId)?.isDefault ?? false;

    const createProductRequest = async () => {
        if (!projectId) return setError("Missing project context");
        if (!form.name.trim()) return setError("Product name is required");

        try {
            setSaving(true);
            setError(null);

            const payload: CreateProductInput = {
                name: form.name.trim(),
                description: form.description.trim() || null,
                categoryId: form.categoryId || null,
                hsCode: form.hsCode.trim() || null,
                unitOfMeasureId: form.unitOfMeasureId || null,
                taxRate: form.taxRate,
                imageUrls: [],
                slug: createSlug(form.name),
                isActive: true,
                tags: parseTags(form.tags),
                skus: [
                    {
                        name: form.name.trim(),
                        description: form.description.trim() || null,
                        code: createSku(form.name),
                        barcode: createBarcode(form.name),
                        buyingPrice: Number(form.buyingPrice || 0),
                        dealerPrice: null,
                        sellingPrice: Number(form.sellingPrice || 0),
                        minSellingPrice: null,
                        autoUpdate: form.autoUpdate,
                        manageStock: form.manageStock,
                        minStockLevel: 0,
                        hasBatches: form.hasBatches,
                        hasInstances: isDefaultUnit ? form.hasInstances : false,
                        stockTrackingMethod: form.stockTrackingMethod,
                        valuationMethod: form.valuationMethod,
                    },
                ],
            };

            const created = await createProduct(projectId, payload);
            onSuccess(created);
            setIsOpen(false);
        } catch (err: unknown) {
            setError(getErrorMessage(err, "Failed to create product"));
        } finally {
            setSaving(false);
        }
    };

    const handleSubmit = async () => {
        if (!projectId) return setError("Missing project context");
        const trimmedName = form.name.trim();
        if (!trimmedName) return setError("Product name is required");

        try {
            setSaving(true);
            setError(null);
            const { data: existingProducts } = await getProducts(projectId, {
                page: 1,
                limit: 20,
                search: trimmedName,
            });
            const hasDuplicate = existingProducts.some(
                (product) => product.name.trim().toLowerCase() === trimmedName.toLowerCase(),
            );
            if (hasDuplicate) {
                setSaving(false);
                setDuplicateNameWarning(true);
                return;
            }
        } catch {
            // If the duplicate check fails, fall through and let creation proceed.
        } finally {
            setSaving(false);
        }

        await createProductRequest();
    };

    // Shared style constants
    const labelClasses = "block text-[11px] font-medium leading-[14px] text-[#414844] mb-1";
    const inputClasses =
        "w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 shadow-none";

    return (
        <>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="sm:max-w-2xl w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-[#f8f9ff] rounded-xl shadow-lg [&>button]:hidden">
                    <DialogHeader className="flex flex-row items-start justify-between px-6 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                        <div>
                            <DialogTitle className="text-[24px] leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                                Quick Add Product
                            </DialogTitle>
                            <DialogDescription className="text-sm text-[#414844]">
                                Add a product with one SKU. You can configure more details later.
                            </DialogDescription>
                        </div>
                    </DialogHeader>

                    <CategoryDialog
                        open={isCategoryDialogOpen}
                        onOpenChange={setIsCategoryDialogOpen}
                        onSuccess={(newCategory) => {
                            setCategories((prev) => [...prev, newCategory]);
                            setField("categoryId", newCategory.id);
                        }}
                    />

                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {error && (
                            <div className="rounded border border-[#ba1a1a] bg-[#ffdad6] p-3 text-sm text-[#93000a] flex items-center gap-2">
                                <AlertCircle className="h-4 w-4" />
                                {error}
                            </div>
                        )}

                        {loading ? (
                            <div className="flex h-40 items-center justify-center text-sm text-[#414844]">
                                Loading form data...
                            </div>
                        ) : (
                            <div className="grid gap-x-6 gap-y-4">
                                <div>
                                    <label htmlFor="qa-name" className={labelClasses}>
                                        Product Name <span className="text-[#ba1a1a]">*</span>
                                    </label>
                                    <Input
                                        id="qa-name"
                                        value={form.name}
                                        onChange={(e) => setField("name", e.target.value)}
                                        placeholder="e.g. Premium Coffee Beans"
                                        className={inputClasses}
                                    />
                                </div>

                                <div className="grid gap-x-6 gap-y-4 sm:grid-cols-3">
                                    <div>
                                        <label htmlFor="qa-hs-code" className={labelClasses}>
                                            HS Code
                                        </label>
                                        <Input
                                            id="qa-hs-code"
                                            value={form.hsCode}
                                            onChange={(e) => setField("hsCode", e.target.value)}
                                            placeholder="e.g. 090111"
                                            className={inputClasses}
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="qa-category" className={labelClasses}>
                                            Category
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <SearchSelect
                                                options={categories.map((cat) => ({
                                                    value: cat.id,
                                                    label: cat.name,
                                                }))}
                                                value={form.categoryId}
                                                onSelect={(value) => setField("categoryId", value)}
                                                placeholder="Select category"
                                                className="flex-1"
                                            />
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-10 w-10 rounded border-[#c1c8c2] bg-white shadow-none text-[#414844] hover:bg-[#eff4ff]"
                                                onClick={() => setIsCategoryDialogOpen(true)}
                                            >
                                                <Plus className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="qa-unit" className={labelClasses}>
                                            Unit
                                        </label>
                                        <Select
                                            value={form.unitOfMeasureId}
                                            onValueChange={(value) =>
                                                setField("unitOfMeasureId", value)
                                            }
                                        >
                                            <SelectTrigger id="qa-unit" className={inputClasses}>
                                                <SelectValue placeholder="Select unit" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {units.map((unit) => (
                                                    <SelectItem key={unit.id} value={unit.id}>
                                                        {unit.name} ({unit.symbol})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="grid gap-x-6 gap-y-4 sm:grid-cols-3">
                                    <div>
                                        <label htmlFor="qa-buying-price" className={labelClasses}>
                                            Buying Price
                                        </label>
                                        <Input
                                            id="qa-buying-price"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={form.buyingPrice}
                                            onChange={(e) =>
                                                setField("buyingPrice", Number(e.target.value || 0))
                                            }
                                            className={inputClasses}
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="qa-selling-price" className={labelClasses}>
                                            Selling Price
                                        </label>
                                        <Input
                                            id="qa-selling-price"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={form.sellingPrice}
                                            onChange={(e) =>
                                                setField("sellingPrice", Number(e.target.value || 0))
                                            }
                                            className={inputClasses}
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="qa-tax-rate" className={labelClasses}>
                                            Tax Rate
                                        </label>
                                        <Select
                                            value={form.taxRate}
                                            onValueChange={(value) =>
                                                setField("taxRate", value as ProductTaxRateValue)
                                            }
                                        >
                                            <SelectTrigger id="qa-tax-rate" className={inputClasses}>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="STANDARD_TAX">
                                                    Standard Tax
                                                </SelectItem>
                                                <SelectItem value="ZERO_TAX">Zero Tax</SelectItem>
                                                <SelectItem value="NO_TAX">No Tax</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="qa-description" className={labelClasses}>
                                        Description
                                    </label>
                                    <textarea
                                        id="qa-description"
                                        value={form.description}
                                        onChange={(e) => setField("description", e.target.value)}
                                        placeholder="Optional notes"
                                        rows={3}
                                        className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus:outline-none focus:border-[#012d1d] focus:ring-1 focus:ring-[#012d1d] transition-colors resize-none"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="qa-tags" className={labelClasses}>
                                        Tags
                                    </label>
                                    <Input
                                        id="qa-tags"
                                        value={form.tags}
                                        onChange={(e) => setField("tags", e.target.value)}
                                        placeholder="coffee, wholesale"
                                        className={inputClasses}
                                    />
                                    <p className="text-[11px] text-[#414844] mt-1">
                                        Separate multiple tags using commas.
                                    </p>
                                </div>

                                <div className="rounded border border-[#c1c8c2] bg-[#f8f9ff] p-4 space-y-4">
                                    <div className="flex flex-wrap items-center gap-4">
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="qa-manage-stock"
                                                checked={form.manageStock}
                                                onCheckedChange={(value) =>
                                                    setField("manageStock", Boolean(value))
                                                }
                                            />
                                            <label htmlFor="qa-manage-stock" className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
                                                Manage Stock
                                            </label>
                                        </div>
                                        {form.manageStock && (
                                            <>
                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        id="qa-has-batches"
                                                        checked={form.hasBatches}
                                                        onCheckedChange={(value) =>
                                                            setField("hasBatches", Boolean(value))
                                                        }
                                                    />
                                                    <label htmlFor="qa-has-batches" className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
                                                        Has Batches
                                                    </label>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        id="qa-has-instances"
                                                        checked={form.hasInstances}
                                                        onCheckedChange={(value) =>
                                                            setField("hasInstances", Boolean(value))
                                                        }
                                                        disabled={!isDefaultUnit}
                                                        className="disabled:opacity-50 disabled:cursor-not-allowed"
                                                    />
                                                    <label
                                                        htmlFor="qa-has-instances"
                                                        className={`text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 ${isDefaultUnit ? "cursor-pointer" : "cursor-not-allowed opacity-50"}`}
                                                    >
                                                        Has Instances
                                                    </label>
                                                </div>
                                            </>
                                        )}
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="qa-auto-update"
                                                checked={form.autoUpdate}
                                                onCheckedChange={(value) =>
                                                    setField("autoUpdate", Boolean(value))
                                                }
                                            />
                                            <label htmlFor="qa-auto-update" className="text-sm font-medium leading-none text-[#0d1c2f] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
                                                Auto Update
                                            </label>
                                        </div>
                                    </div>

                                    {form.manageStock && (
                                        <>
                                            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 pt-4 border-t border-[#c1c8c2]">
                                                <div>
                                                    <label htmlFor="qa-stock-method" className={labelClasses}>
                                                        Stock Tracking Method
                                                    </label>
                                                    <Select
                                                        value={form.stockTrackingMethod}
                                                        onValueChange={(value) =>
                                                            setField(
                                                                "stockTrackingMethod",
                                                                value as StockTrackingMethod,
                                                            )
                                                        }
                                                    >
                                                        <SelectTrigger
                                                            id="qa-stock-method"
                                                            className={inputClasses}
                                                        >
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="LOCATION">
                                                                By Location
                                                            </SelectItem>
                                                            <SelectItem value="GLOBAL">
                                                                Global
                                                            </SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div>
                                                    <label htmlFor="qa-valuation-method" className={labelClasses}>
                                                        Valuation Method
                                                    </label>
                                                    <Select
                                                        value={form.valuationMethod}
                                                        onValueChange={(value) =>
                                                            setField(
                                                                "valuationMethod",
                                                                value as ProductValuationMethod,
                                                            )
                                                        }
                                                    >
                                                        <SelectTrigger
                                                            id="qa-valuation-method"
                                                            className={inputClasses}
                                                        >
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="FIFO">FIFO</SelectItem>
                                                            <SelectItem value="LIFO">LIFO</SelectItem>
                                                            <SelectItem value="AVERAGE_COST">
                                                                Average Cost
                                                            </SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="p-6 border-t border-[#c1c8c2] bg-white flex flex-col md:flex-row items-center justify-end gap-3 m-0">
                        <Button
                            variant="outline"
                            onClick={() => setIsOpen(false)}
                            disabled={saving}
                            className="px-4 py-2 text-[12px] font-semibold text-[#414844] bg-transparent border border-[#c1c8c2] rounded hover:bg-[#eff4ff] transition-colors w-full md:w-auto h-10 shadow-none"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={() => void handleSubmit()}
                            disabled={saving || loading}
                            className="px-4 py-2 text-[12px] font-semibold text-white bg-[#1b4332] rounded hover:bg-[#1b4332]/90 transition-opacity flex items-center justify-center gap-2 w-full md:w-auto h-10 border-none shadow-sm"
                        >
                            {saving ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <span>{saving ? "Creating..." : "Create Product"}</span>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={duplicateNameWarning} onOpenChange={setDuplicateNameWarning}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Product name already exists</AlertDialogTitle>
                        <AlertDialogDescription>
                            A product named "{form.name.trim()}" already exists. Do you want to
                            proceed and create another product with the same name?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                setDuplicateNameWarning(false);
                                void createProductRequest();
                            }}
                        >
                            Proceed Anyway
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
