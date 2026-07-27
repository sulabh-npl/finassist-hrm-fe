import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
    Edit2,
    PackageSearch,
    AlertCircle,
    Layers,
    Box,
    Printer,
    Download,
    DollarSign,
    Activity,
    Info,
    Settings2,
    ArrowLeft,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EnumBadge } from "@/components/modules/enum-badge";
import { Button } from "@/components/ui/button";
import { useProject } from "@/providers/project-provider";
import type { Product } from "@/types/inventory";
import { getProductById } from "./api";
import { ProductDialog } from "./product-dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BsThreeDots } from "react-icons/bs";
import { printProductDetails } from "@/utils/print/product";
import { SKUDialog } from "./sku-dialog";
import { formatAmount } from "@/utils/currency";
import { usePermissions } from "@/hooks/use-permissions";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InstanceLedger } from "./components/instance-ledger";

const DetailItem = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="space-y-1">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</p>
        <div className="text-sm text-gray-900 font-medium">{value || "—"}</div>
    </div>
);

const SkuStat = ({
    label,
    value,
    highlight = false,
    isMono = false,
}: {
    label: string;
    value: React.ReactNode;
    highlight?: boolean;
    isMono?: boolean;
}) => (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0 last:pb-0">
        <span className="text-sm font-medium text-gray-500">{label}</span>
        <span
            className={`text-sm ${highlight ? "font-bold text-gray-900" : "text-gray-700 font-medium"} ${isMono ? "font-mono" : ""}`}
        >
            {value || "—"}
        </span>
    </div>
);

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

export default function InventoryProductDetailPage() {
    const { projectId, project } = useProject();
    const { productId } = useParams();
    const { hasPermission } = usePermissions();

    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    const [skuEditOpen, setSkuEditOpen] = useState<string | null>(null);

    const listPath = `/dash/projects/${projectId}/inventory/products`;
    const hasSerializedSku = product?.skus?.some((sku) => sku.hasInstances) ?? false;

    const fetchProduct = useCallback(async () => {
        if (!projectId || !productId) return;
        try {
            setLoading(true);
            setError(null);
            const productData = await getProductById(projectId, productId);
            setProduct(productData);
        } catch (error: unknown) {
            setError(getErrorMessage(error, "Failed to fetch product details."));
            setProduct(null);
        } finally {
            setLoading(false);
        }
    }, [productId, projectId]);

    useEffect(() => {
        void fetchProduct();
    }, [fetchProduct]);

    if (loading) {
        return (
            <div className="space-y-8 animate-pulse p-8">
                <Skeleton className="h-5 w-40 rounded" />
                <div className="space-y-6">
                    <div className="flex justify-between border-b border-gray-200 pb-6">
                        <div className="space-y-3">
                            <Skeleton className="h-12 w-64 rounded-md" />
                            <div className="flex gap-2">
                                <Skeleton className="h-6 w-32 rounded-full" />
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <Skeleton className="h-10 w-10 rounded-sm" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-4 xl:col-span-3 space-y-6">
                            <Skeleton className="h-[400px] rounded-sm" />
                        </div>
                        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
                            <Skeleton className="h-[300px] rounded-sm" />
                            <Skeleton className="h-[300px] rounded-sm" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!loading && !error && !product) {
        return (
            <div className="space-y-6 pb-12 p-8">
                <Link
                    to={listPath}
                    className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Products
                </Link>
                <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-gray-300 bg-gray-50 py-16 px-4 text-center">
                    <PackageSearch className="h-10 w-10 text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900">Product Not Found</h3>
                    <p className="mt-1 text-sm text-gray-500 max-w-sm">
                        The product you are looking for does not exist or has been removed.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Navigation & Header */}
            <div className="space-y-2">
                <Link
                    to={listPath}
                    className="inline-flex items-center text-sm text-gray-500 hover:text-gray-900 transition-colors"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Products
                </Link>

                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between border-b border-gray-200 pb-2">
                    <div className="space-y-2 flex gap-4">
                        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 flex items-center gap-3">
                            {product?.name || "Product Details"}
                        </h1>
                        {product && (
                            <div className="flex items-center scale-90 origin-left">
                                <EnumBadge
                                    type="Boolean"
                                    value={product.isActive}
                                    label={product.isActive ? "Active" : "Inactive"}
                                />
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    className="h-9 w-9 p-0 rounded-sm bg-white border-gray-200"
                                >
                                    <BsThreeDots className="h-4 w-4 text-gray-600 rotate-90" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 rounded-sm">
                                <DropdownMenuGroup>
                                    <DropdownMenuItem
                                        onClick={() =>
                                            printProductDetails(product!, project!, false)
                                        }
                                        className="cursor-pointer"
                                    >
                                        <Printer className="mr-2 h-4 w-4 text-gray-500" />
                                        Print Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() =>
                                            printProductDetails(product!, project!, true)
                                        }
                                        className="cursor-pointer"
                                    >
                                        <Download className="mr-2 h-4 w-4 text-gray-500" />
                                        Download PDF
                                    </DropdownMenuItem>
                                    {hasPermission("MANAGE_PRODUCTS") && (
                                        <DropdownMenuItem
                                            onClick={() => setEditOpen(true)}
                                            className="cursor-pointer"
                                        >
                                            <Edit2 className="mr-2 h-4 w-4 text-gray-500" />
                                            Edit Product
                                        </DropdownMenuItem>
                                    )}
                                </DropdownMenuGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </div>

            {error && (
                <div className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            {product && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* LEFT COLUMN: Sticky Product Profile */}
                    <div className="lg:col-span-4 xl:col-span-3 space-y-6 lg:sticky lg:top-6">
                        <div className="rounded-sm border border-gray-200 bg-white  flex flex-col overflow-hidden">
                            <div className="p-6 pb-4 border-b border-gray-200">
                                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                                    <Info className="mr-2 h-4 w-4 text-gray-400" />
                                    Product Profile
                                </h2>
                            </div>
                            <div className="p-6 space-y-5">
                                <DetailItem label="Product Name" value={product.name} />
                                <DetailItem
                                    label="Product Code"
                                    value={
                                        <span className="font-mono text-sm bg-gray-50 px-2 py-1 rounded-sm border border-gray-200">
                                            {product.code}
                                        </span>
                                    }
                                />
                                <DetailItem
                                    label="HS Code"
                                    value={
                                        <span className="font-mono text-sm bg-gray-50 px-2 py-1 rounded-sm border border-gray-200">
                                            {product.hsCode || "—"}
                                        </span>
                                    }
                                />
                                <DetailItem label="Category" value={product.category?.name} />
                                <DetailItem
                                    label="Unit of Measure"
                                    value={
                                        product.unitOfMeasure
                                            ? `${product.unitOfMeasure.name} (${product.unitOfMeasure.symbol})`
                                            : "—"
                                    }
                                />
                                <DetailItem label="Slug" value={product.slug} />

                                <div className="pt-2">
                                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                                        Tags
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {(product.tags || []).length === 0 ? (
                                            <span className="text-sm text-gray-400 italic">
                                                No tags
                                            </span>
                                        ) : (
                                            product.tags?.map((tag) => (
                                                <Badge
                                                    key={`${product.id}-${tag}`}
                                                    variant="secondary"
                                                    className="px-2.5 py-0.5 text-xs font-medium bg-gray-100 text-gray-700 rounded-sm border-transparent shadow-none"
                                                >
                                                    {tag}
                                                </Badge>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {product.imageUrls?.length > 0 && (
                            <div className="rounded-sm border border-gray-200 bg-white  flex flex-col overflow-hidden">
                                <div className="p-6 pb-4 border-b border-gray-200">
                                    <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                                        <Box className="mr-2 h-4 w-4 text-gray-400" />
                                        Images
                                    </h2>
                                </div>
                                <div className="p-6">
                                    <div className="grid grid-cols-2 gap-3">
                                        {product.imageUrls.map((url, index) => (
                                            <div
                                                key={`${product.id}-image-${index}`}
                                                className="group relative overflow-hidden rounded-sm border border-gray-200 bg-gray-50"
                                            >
                                                <div className="absolute left-2 top-2 z-10 rounded-sm bg-gray-900/70 px-1.5 py-0.5 text-[10px] font-medium text-white font-mono">
                                                    #{index + 1}
                                                </div>
                                                <img
                                                    src={url}
                                                    alt={`${product.name} image ${index + 1}`}
                                                    className="aspect-square h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {product.description && (
                            <div className="rounded-sm border border-gray-200 bg-white flex flex-col overflow-hidden">
                                <div className="p-6 pb-4 border-b border-gray-200">
                                    <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                                        <Layers className="mr-2 h-4 w-4 text-gray-400" />
                                        Description
                                    </h2>
                                </div>
                                <div className="p-6">
                                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                                        {product.description}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: Stacked SKU Cards */}
                    <div className="lg:col-span-8 xl:col-span-9 space-y-4">
                        <Tabs defaultValue="variants" className="w-full gap-4">
                            <TabsList>
                                <TabsTrigger value="variants">Variants</TabsTrigger>
                                {hasSerializedSku && (
                                    <TabsTrigger value="instance-ledger">
                                        Instance Ledger
                                    </TabsTrigger>
                                )}
                            </TabsList>

                            <TabsContent value="variants" className="space-y-4">
                                <div className="flex items-center justify-between pb-2">
                                    <h2 className="text-xl font-bold text-gray-900">
                                        Product Variants (SKUs)
                                    </h2>
                                    <Badge
                                        variant="secondary"
                                        className="bg-white border border-gray-200 text-gray-600 font-medium rounded-sm px-3 py-1"
                                    >
                                        {product.skus?.length || 0} Total SKUs
                                    </Badge>
                                </div>

                                {product.skus && product.skus.length > 0 ? (
                                    <div className="flex flex-col gap-6">
                                        {product.skus.map((sku) => (
                                            <div
                                                key={sku.id}
                                                className="rounded-sm border border-gray-200 bg-white  flex flex-col overflow-hidden"
                                            >
                                                {/* SKU Header */}
                                                <div className="border-b border-gray-200 bg-gray-50/50 py-2 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                    <div className="space-y-1">
                                                        <h3 className="text-lg font-bold text-gray-900 tracking-tight">
                                                            {sku.name}
                                                        </h3>
                                                        <p className="font-mono text-sm font-medium text-gray-500">
                                                            Code:{" "}
                                                            <span className="text-gray-900">
                                                                {sku.code}
                                                            </span>
                                                        </p>
                                                    </div>

                                                    <div className="flex items-center gap-3">
                                                        <div className="scale-90 origin-right mr-1">
                                                            <EnumBadge
                                                                type="Boolean"
                                                                value={sku.isActive}
                                                                label={
                                                                    sku.isActive
                                                                        ? "Active"
                                                                        : "Inactive"
                                                                }
                                                            />
                                                        </div>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            asChild
                                                            className="bg-white border-gray-200 text-gray-700 hover:bg-gray-50 h-8 rounded-sm"
                                                        >
                                                            <Link
                                                                to={`/dash/projects/${projectId}/reports/stock-ledger?skuId=${sku.id}`}
                                                            >
                                                                <Activity className="h-3.5 w-3.5 mr-2 text-gray-500" />
                                                                Stock Ledger
                                                            </Link>
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            asChild
                                                            className="bg-white border-gray-200 text-gray-700 hover:bg-gray-50 h-8 rounded-sm"
                                                        >
                                                            <Link
                                                                to={`/dash/projects/${projectId}/admin/opening-balance?type=inventory&skuId=${sku.id}`}
                                                            >
                                                                <Layers className="h-3.5 w-3.5 mr-2 text-gray-500" />
                                                                Create Opening Stock
                                                            </Link>
                                                        </Button>
                                                        {hasPermission("MANAGE_PRODUCTS") && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() =>
                                                                    setSkuEditOpen(sku.id)
                                                                }
                                                                className=""
                                                            >
                                                                <Edit2 className="h-3.5 w-3.5 text-gray-500" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* SKU Body */}
                                                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-100">
                                                    {/* Pricing Column */}
                                                    <div className="p-4 bg-white">
                                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4 flex items-center">
                                                            <DollarSign className="mr-2 h-4 w-4 text-gray-400" />
                                                            Pricing Configuration
                                                        </h4>
                                                        <div className="flex flex-col">
                                                            <SkuStat
                                                                label="Cost Price"
                                                                value={formatAmount(
                                                                    sku.buyingPrice,
                                                                )}
                                                                isMono
                                                            />
                                                            <SkuStat
                                                                label="Selling Price"
                                                                value={formatAmount(
                                                                    sku.sellingPrice,
                                                                )}
                                                                highlight
                                                                isMono
                                                            />
                                                            <SkuStat
                                                                label="Dealer Price"
                                                                value={formatAmount(
                                                                    sku.dealerPrice || 0,
                                                                )}
                                                                isMono
                                                            />
                                                            <SkuStat
                                                                label="Min Selling Price"
                                                                value={formatAmount(
                                                                    sku.minSellingPrice || 0,
                                                                )}
                                                                isMono
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Inventory Column */}
                                                    <div className="p-6 bg-gray-50/30">
                                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4 flex items-center">
                                                            <Activity className="mr-2 h-4 w-4 text-gray-400" />
                                                            Inventory Rules
                                                        </h4>
                                                        <div className="flex flex-col">
                                                            <SkuStat
                                                                label="Manage Stock"
                                                                value={
                                                                    <div className="scale-90 origin-right">
                                                                        <EnumBadge
                                                                            type="Boolean"
                                                                            value={sku.manageStock}
                                                                            label={
                                                                                sku.manageStock
                                                                                    ? "Enabled"
                                                                                    : "Disabled"
                                                                            }
                                                                        />
                                                                    </div>
                                                                }
                                                            />
                                                            <SkuStat
                                                                label="Min Stock Level"
                                                                value={sku.minStockLevel.toString()}
                                                                highlight
                                                                isMono
                                                            />
                                                            <SkuStat
                                                                label="Tracking Method"
                                                                value={
                                                                    <EnumBadge
                                                                        type="StockTrackingMethod"
                                                                        value={
                                                                            sku.stockTrackingMethod
                                                                        }
                                                                    />
                                                                }
                                                            />
                                                            <SkuStat
                                                                label="Valuation Method"
                                                                value={
                                                                    <EnumBadge
                                                                        type="ProductValuationMethod"
                                                                        value={sku.valuationMethod}
                                                                    />
                                                                }
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-gray-300 bg-gray-50 py-16 px-4 text-center">
                                        <PackageSearch className="mb-4 h-10 w-10 text-gray-400" />
                                        <h3 className="text-lg font-semibold text-gray-900">
                                            No variants configured
                                        </h3>
                                        <p className="text-sm text-gray-500 mt-1 max-w-sm">
                                            Add SKUs to this product to manage individual pricing,
                                            stock levels, and barcodes.
                                        </p>
                                        <Button
                                            className="mt-6 bg-[#004D40] text-white hover:bg-[#00382E] rounded-sm "
                                            onClick={() => setEditOpen(true)}
                                        >
                                            <Settings2 className="w-4 h-4 mr-2" /> Configure SKUs
                                        </Button>
                                    </div>
                                )}
                            </TabsContent>

                            {hasSerializedSku && (
                                <TabsContent value="instance-ledger">
                                    <InstanceLedger productId={product.id} />
                                </TabsContent>
                            )}
                        </Tabs>
                    </div>
                </div>
            )}

            {/* Modals */}
            {product && (
                <ProductDialog
                    open={editOpen}
                    onOpenChange={setEditOpen}
                    product={product}
                    onSuccess={(nextProduct) => {
                        setProduct((prev) => (prev ? { ...prev, ...nextProduct } : prev));
                        setEditOpen(false);
                    }}
                />
            )}

            {skuEditOpen && product && (
                <SKUDialog
                    open={!!skuEditOpen}
                    onOpenChange={(val) => {
                        if (!val) setSkuEditOpen(null);
                    }}
                    sku={product.skus?.find((s) => s.id === skuEditOpen)}
                    onSuccess={(sku) => {
                        const updatedSKUs =
                            product.skus?.map((s) => (s.id === sku.id ? sku : s)) || [];
                        setProduct({ ...product, skus: updatedSKUs });
                        setSkuEditOpen(null);
                    }}
                />
            )}
        </div>
    );
}
