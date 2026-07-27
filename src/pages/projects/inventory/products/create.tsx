import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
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
import { useProject } from "@/providers/project-provider";
import { ChevronRight, ChevronLeft } from "lucide-react";
import {
    createProduct,
    getAllCategories,
    getProducts,
    type CreateProductInput,
    type ProductTaxRateValue,
} from "./api";
import { getUnits } from "../units/api";
import type {
    ProductCategory,
    ProductValuationMethod,
    StockTrackingMethod,
    UnitOfMeasure,
} from "@/types/inventory";
import ManageVariantStep from "./components/ManageVariantStep";
import ReviewStep from "./components/ReviewStep";
import ProductCreateGeneralStep from "./components/GeneralStep";

// --- Types & Helpers ---

export type SkuState = {
    name: string;
    description: string;
    code: string;
    barcode: string;
    buyingPrice: number;
    dealerPrice: number;
    sellingPrice: number;
    minSellingPrice: number;
    autoUpdate: boolean;
    manageStock: boolean;

    hasBatches: boolean;
    hasInstances: boolean;

    minStockLevel: number;
    stockTrackingMethod: StockTrackingMethod;
    valuationMethod: ProductValuationMethod;
};

export type FormState = {
    name: string;
    description: string;
    categoryId: string;
    taxRate: ProductTaxRateValue;
    imageUrls: string[];
    slug: string;
    unitOfMeasureId: string;
    tags: string;
    isActive: boolean;
    skus: SkuState[];
};

const createEmptySku = (baseName = ""): SkuState => {
    return {
        // id: randomToken(8),
        name: baseName,
        description: "",
        code: baseName ? createSku(baseName) : "",
        barcode: baseName ? createBarcode(baseName) : "",
        minStockLevel: 0,
        stockTrackingMethod: "LOCATION",
        valuationMethod: "FIFO",
        autoUpdate: true,
        manageStock: true,
        hasBatches: false,
        hasInstances: false,
        buyingPrice: 0,
        dealerPrice: 0,
        sellingPrice: 0,
        minSellingPrice: 0,
    };
};

const EMPTY_FORM: FormState = {
    name: "",
    description: "",
    categoryId: "",
    imageUrls: [],
    taxRate: "STANDARD_TAX",
    slug: "",
    unitOfMeasureId: "",
    tags: "",
    isActive: true,
    skus: [],
};

const parseTags = (value: string): string[] =>
    value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

const getErrorMessage = (error: unknown, fallback: string) => {
    if (typeof error === "object" && error !== null && "response" in error) {
        const response = (error as any).response;
        if (response?.data?.message) return response.data.message;
    }
    return fallback;
};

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

// --- Shared Tailwind Classes ---
const labelClasses = "block text-[11px] font-medium leading-[14px] text-[#414844] mb-1";
const inputClasses = "w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 shadow-none";

export default function CreateInventoryProductPage() {
    const navigate = useNavigate();
    const { projectId } = useProject();

    const [step, setStep] = useState<number>(1);
    const [hasMultipleVariants, setHasMultipleVariants] = useState(false);

    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [categories, setCategories] = useState<ProductCategory[]>([]);
    const [units, setUnits] = useState<UnitOfMeasure[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [skuTouched, setSkuTouched] = useState(false);
    const [slugTouched, setSlugTouched] = useState(false);
    const [duplicateNameWarning, setDuplicateNameWarning] = useState(false);

    useEffect(() => {
        const loadInitialData = async () => {
            if (!projectId) return;
            try {
                setLoading(true);
                const [allCategories, allUnits] = await Promise.all([
                    getAllCategories(projectId),
                    getUnits(projectId),
                ]);
                setCategories(allCategories);
                setUnits(allUnits);

                setForm((prev) => ({
                    ...prev,
                    skus: [createEmptySku()],
                }));
            } catch {
                setError("Failed to load initial configuration data.");
            } finally {
                setLoading(false);
            }
        };
        void loadInitialData();
    }, [projectId]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const updateSku = (index: number, field: keyof SkuState, value: any) => {
        setForm((prev) => {
            const newSkus = [...prev.skus];
            newSkus[index] = { ...newSkus[index], [field]: value };
            return { ...prev, skus: newSkus };
        });
    };

    const handleNameChange = (value: string) => {
        setField("name", value);
        if (!value.trim()) return;

        if (!slugTouched) setField("slug", createSlug(value));

        if (form.skus.length > 0) {
            updateSku(0, "name", value);
            if (!skuTouched) {
                updateSku(0, "code", createSku(value));
                if (!form.skus[0].barcode.trim()) {
                    updateSku(0, "barcode", createBarcode(value));
                }
            }
        }
    };
    const handleDescriptionChange = (value: string) => {
        setField("description", value);
        if (form.skus.length > 0) {
            updateSku(0, "description", value);
        }
    };

    const handleCategoryChange = (value: string) => {
        setField("categoryId", value);
        if (!form.tags.trim()) {
            const category = categories.find((item) => item.id === value);
            if (category?.name) setField("tags", toSlug(category.name));
        }
    };

    const addNewVariant = () => {
        const template = form.skus[0];
        const newVariantName = form.name
            ? `${form.name} - Variant ${form.skus.length + 1}`
            : `Variant ${form.skus.length + 1}`;

        const newVariant = createEmptySku(newVariantName);
        newVariant.description = form.description;
        newVariant.buyingPrice = template.buyingPrice;
        newVariant.sellingPrice = template.sellingPrice;
        newVariant.dealerPrice = template.dealerPrice;
        newVariant.minSellingPrice = template.minSellingPrice;
        newVariant.manageStock = template.manageStock;

        setForm((prev) => ({ ...prev, skus: [...prev.skus, newVariant] }));
    };

    const removeVariant = (index: number) => {
        setForm((prev) => ({
            ...prev,
            skus: prev.skus.filter((_, i) => i !== index),
        }));
    };

    const proceedToNextStep = () => {
        if (!form.name.trim() || !form.slug.trim()) {
            setError("Product Name and Slug are required.");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        setError(null);
        if (step === 1 && !hasMultipleVariants) {
            setStep(3);
        } else {
            setStep((prev) => prev + 1);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const createProductRequest = async () => {
        if (!projectId) return setError("Missing project context");
        try {
            setSaving(true);
            setError(null);

            const isDefaultUnit = units.find((u) => u.id === form.unitOfMeasureId)?.isDefault ?? false;

            const payload: CreateProductInput = {
                ...form,
                tags: parseTags(form.tags),
                skus: form.skus.map(sku => ({
                    ...sku,
                    hasInstances: isDefaultUnit ? sku.hasInstances : false,
                })),
            };

            const created = await createProduct(projectId, payload);
            navigate(`/dash/projects/${projectId}/inventory/products/${created.id}`);
        } catch (err: unknown) {
            setError(getErrorMessage(err, "Failed to create product"));
        } finally {
            setSaving(false);
        }
    };

    const handleSubmit = async () => {
        if (!projectId) return setError("Missing project context");
        const trimmedName = form.name.trim();

        if (trimmedName) {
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
        }

        await createProductRequest();
    };

    if (loading || form.skus.length === 0) {
        return (
            <div className="flex min-h-[400px] items-center justify-center text-slate-500">
                Loading product configuration...
            </div>
        );
    }

    const primarySku = form.skus[0];
    const isDefaultUnit = units.find((u) => u.id === form.unitOfMeasureId)?.isDefault ?? false;

    return (
        <section className="mx-auto container space-y-6 pb-12">
            {/* Header */}
            <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-3xl leading-tight tracking-tight font-semibold text-[#0d1c2f]">
                        Create Product
                    </h1>
                    <p className="text-sm text-[#414844]">
                        Add a new item to your inventory, configure pricing, and track stock.
                    </p>
                </div>
                <Button
                    variant="outline"
                    className="px-4 py-2 text-[12px] font-semibold text-[#414844] bg-transparent border border-[#c1c8c2] rounded hover:bg-[#eff4ff] transition-colors h-10 shadow-none"
                    asChild
                >
                    <Link to={`/dash/projects/${projectId}/inventory/products`}>Cancel</Link>
                </Button>
            </header>

            {/* Error Banner */}
            {error && (
                <div className="rounded border border-[#ba1a1a] bg-[#ffdad6] p-3 text-sm text-[#93000a] flex items-center gap-2">
                    {error}
                </div>
            )}

            <div className="border border-[#c1c8c2] bg-[#f8f9ff] rounded-xl shadow-lg overflow-hidden flex flex-col">
                {/* Stepper Header */}
                <div className="flex items-center gap-2 border-b border-[#c1c8c2] bg-white px-6 py-4 text-sm font-medium text-[#414844]">
                    <div
                        className={`flex items-center gap-2 ${step >= 1 ? "text-[#0d1c2f]" : ""}`}
                    >
                        <div
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${step >= 1 ? "bg-[#1b4332] text-white" : "bg-slate-200 text-[#414844]"}`}
                        >
                            1
                        </div>
                        General Info
                    </div>
                    <ChevronRight className="h-4 w-4 mx-2 text-[#c1c8c2]" />
                    <div
                        className={`flex items-center gap-2 ${step >= 2 && hasMultipleVariants ? "text-[#0d1c2f]" : hasMultipleVariants ? "text-[#414844]" : "text-[#414844] opacity-50"}`}
                    >
                        <div
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${step >= 2 && hasMultipleVariants ? "bg-[#1b4332] text-white" : "bg-slate-200 text-[#414844]"}`}
                        >
                            2
                        </div>
                        Variants
                    </div>
                    <ChevronRight className="h-4 w-4 mx-2 text-[#c1c8c2]" />
                    <div
                        className={`flex items-center gap-2 ${step === 3 ? "text-[#0d1c2f]" : "text-[#414844]"}`}
                    >
                        <div
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${step === 3 ? "bg-[#1b4332] text-white" : "bg-slate-200 text-[#414844]"}`}
                        >
                            3
                        </div>
                        Review
                    </div>
                </div>

                {/* ================= STEP 1: GENERAL INFO & DEFAULT PRICING ================= */}
                {step === 1 && (
                    <ProductCreateGeneralStep
                        form={form}
                        categories={categories}
                        units={units}
                        toSlug={toSlug}
                        handleCategoryChange={handleCategoryChange}
                        handleDescriptionChange={handleDescriptionChange}
                        handleNameChange={handleNameChange}
                        setHasMultipleVariants={setHasMultipleVariants}
                        setSlugTouched={setSlugTouched}
                        primarySku={primarySku}
                        labelClasses={labelClasses}
                        inputClasses={inputClasses}
                        onAddCategory={(cat) => {
                            setCategories((prev) => [...prev, cat]);
                            handleCategoryChange(cat.id);
                        }}
                        onAddUnit={(unit) => {
                            setUnits((prev) => [...prev, unit]);
                            setField("unitOfMeasureId", unit.id);
                        }}
                        setSkuTouched={setSkuTouched}
                        hasMultipleVariants={hasMultipleVariants}
                        setField={setField}
                        updateSku={updateSku}
                    />
                )}

                {/* ================= STEP 2: MULTIPLE VARIANTS ================= */}
                {step === 2 && hasMultipleVariants && (
                    <ManageVariantStep
                        form={form}
                        updateSku={updateSku}
                        addNewVariant={addNewVariant}
                        removeVariant={removeVariant}
                        isDefaultUnit={isDefaultUnit}
                        labelClasses={labelClasses}
                        inputClasses={inputClasses}
                    />
                )}

                {/* ================= STEP 3: REVIEW & CONFIRM ================= */}
                {step === 3 && (
                    <ReviewStep
                        form={form}
                        categories={categories}
                        hasMultipleVariants={hasMultipleVariants}
                    />
                )}

                {/* ================= FOOTER CONTROLS ================= */}
                <div className="flex items-center justify-between border-t border-[#c1c8c2] bg-white px-6 py-4">
                    <Button
                        variant="outline"
                        onClick={() => {
                            if (step === 3 && !hasMultipleVariants) setStep(1);
                            else setStep(step - 1);
                        }}
                        className={`px-4 py-2 text-[12px] font-semibold text-[#414844] bg-transparent border border-[#c1c8c2] rounded hover:bg-[#eff4ff] transition-colors h-10 shadow-none ${step === 1 ? "invisible" : ""}`}
                    >
                        <ChevronLeft className="mr-2 h-4 w-4" /> Back
                    </Button>

                    {step < 3 ? (
                        <Button
                            onClick={proceedToNextStep}
                            className="px-4 py-2 text-[12px] font-semibold text-white bg-[#1b4332] rounded hover:bg-[#1b4332]/90 transition-opacity flex items-center justify-center h-10 border-none shadow-sm min-w-[140px]"
                        >
                            {step === 1 && hasMultipleVariants ? "Next: Variants" : "Next: Review"}
                            <ChevronRight className="ml-2 h-4 w-4" />
                        </Button>
                    ) : (
                        <Button
                            onClick={handleSubmit}
                            disabled={saving}
                            className="px-4 py-2 text-[12px] font-semibold text-white bg-[#1b4332] rounded hover:bg-[#1b4332]/90 transition-opacity flex items-center justify-center h-10 border-none shadow-sm min-w-[140px]"
                        >
                            {saving ? "Saving Product..." : "Confirm & Create"}
                        </Button>
                    )}
                </div>
            </div>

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
        </section>
    );
}
