import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useParams } from "react-router-dom";
import { ArrowLeft, Edit2, MapPin, AlertCircle, Info, PackageSearch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SimpleTable } from "@/components/modules/simple-table";
import { useProject } from "@/providers/project-provider";
import type { Location, StockBalance } from "@/types/inventory";
import { getLocationById, getProductStockByLocation } from "./api";
import { LocationDialog } from "./location-dialog";
import { linkClass } from "@/lib/styles";
import { usePermissions } from "@/hooks/use-permissions";
import type { ColumnDef } from "@tanstack/react-table";

const formatCurrency = (val: number | undefined | null) =>
    val != null ? Number(val).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—";

export default function InventoryLocationDetailPage() {
    const { projectId } = useProject();
    const { locationId } = useParams();
    const { hasPermission } = usePermissions();

    const [location, setLocation] = useState<Location | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [editOpen, setEditOpen] = useState(false);

    const [stockLoading, setStockLoading] = useState(false);
    const [stockError, setStockError] = useState<string | null>(null);
    const [stockData, setStockData] = useState<StockBalance[]>([]);

    const listPath = `/dash/projects/${projectId}/inventory/locations`;

    const fetchLocation = async () => {
        if (!projectId || !locationId) return;

        try {
            setLoading(true);
            setError(null);
            const data = await getLocationById(projectId, locationId);
            setLocation(data);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to fetch location details.");
            setLocation(null);
        } finally {
            setLoading(false);
        }
    };

    const handleStockLookup = async () => {
        if (!projectId || !locationId) {
            setStockError("Missing project/location context");
            return;
        }

        try {
            setStockLoading(true);
            setStockError(null);
            setStockData([]);

            const data = await getProductStockByLocation(projectId, {
                locationId,
                includeProductDetails: true,
            });
            setStockData(data);
        } catch (err: any) {
            setStockError(
                err?.response?.data?.message || "Failed to fetch stock for this location.",
            );
        } finally {
            setStockLoading(false);
        }
    };

    useEffect(() => {
        void handleStockLookup();
        void fetchLocation();
    }, [projectId, locationId]);

    const totalLocationValue = stockData.reduce(
        (sum, stock) => sum + (stock.unitCost * stock.quantity || 0),
        0,
    );

    const stockColumns = useMemo<ColumnDef<StockBalance>[]>(
        () => [
            {
                id: "product",
                accessorFn: (stock) => stock.sku?.name || "Unknown Product",
                header: "Product",
                cell: ({ row }) =>
                    hasPermission("VIEW_PRODUCTS") ? (
                        <Link
                            to={`/dash/projects/${projectId}/inventory/products/${row.original.sku?.productId || "#"}`}
                            className={linkClass}
                        >
                            {row.original.sku?.name || "Unknown Product"}
                        </Link>
                    ) : (
                        <span>{row.original.sku?.name || "Unknown Product"}</span>
                    ),
                meta: {
                    className: "text-sm font-medium text-gray-900 px-6 py-4",
                    headerClassName: "w-[40%] h-10 text-xs font-semibold text-gray-500 px-6",
                },
            },
            {
                id: "sku",
                accessorFn: (stock) => stock.sku?.code || "",
                header: "SKU",
                cell: ({ row }) => (
                    <span className="font-mono text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                        {row.original.sku?.code || "—"}
                    </span>
                ),
                meta: {
                    className: "py-4 text-sm",
                    headerClassName: "h-10 text-xs font-semibold text-gray-500",
                },
            },
            {
                accessorKey: "quantity",
                header: "Quantity",
                meta: {
                    className: "text-right text-sm font-mono text-gray-900 py-4",
                    headerClassName: "h-10 text-right text-xs font-semibold text-gray-500",
                },
            },
            {
                id: "totalValue",
                accessorFn: (stock) => stock.unitCost * stock.quantity,
                header: "Total Value",
                cell: ({ row }) => formatCurrency(row.original.unitCost * row.original.quantity),
                meta: {
                    className: "text-right text-sm font-mono text-gray-900 px-6 py-4",
                    headerClassName: "h-10 text-right text-xs font-semibold text-gray-500 px-6",
                },
            },
        ],
        [hasPermission, projectId],
    );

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
                            <Skeleton className="h-10 w-24 rounded-sm" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-4 xl:col-span-3">
                            <Skeleton className="h-[250px] rounded-sm" />
                        </div>
                        <div className="lg:col-span-8 xl:col-span-9">
                            <Skeleton className="h-[400px] rounded-sm" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!loading && !error && !location) {
        return (
            <div className="space-y-6 pb-12 p-8">
                <Link
                    to={listPath}
                    className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Locations
                </Link>
                <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-gray-300 bg-gray-50 py-16 px-4 text-center">
                    <MapPin className="h-10 w-10 text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900">Location Not Found</h3>
                    <p className="mt-1 text-sm text-gray-500 max-w-sm">
                        The location you are looking for does not exist or has been removed.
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
                    Back to Locations
                </Link>

                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between border-b border-gray-200 pb-6">
                    <div>
                        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 mb-3 flex items-center gap-3">
                            {location?.name || "Location Details"}
                        </h1>
                        <div className="flex items-center gap-4">
                            <span className="text-sm font-medium text-gray-500 font-mono tracking-tight flex items-center gap-1.5">
                                <MapPin className="h-4 w-4" />
                                Inventory Module
                            </span>

                            {location?.isDefault && (
                                <Badge
                                    variant="outline"
                                    className="bg-emerald-50 text-emerald-700 border-transparent px-2.5 py-0.5 rounded-full flex items-center gap-1.5 font-medium shadow-none scale-90 origin-left"
                                >
                                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    Default Facility
                                </Badge>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {hasPermission("MANAGE_INVENTORY") && (
                            <Button
                                variant="outline"
                                onClick={() => setEditOpen(true)}
                                disabled={!location}
                                className="bg-white border-gray-200 text-gray-700 hover:bg-gray-50 h-9 px-6 rounded-sm shadow-sm"
                            >
                                <Edit2 className="mr-2 h-4 w-4 text-gray-500" />
                                Edit Location
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {error && (
                <div className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            {location && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* LEFT COLUMN: Location Details Panel */}
                    <div className="lg:col-span-4 xl:col-span-3 space-y-6">
                        <div className="rounded-sm border border-gray-200 bg-white shadow-sm flex flex-col overflow-hidden">
                            <div className="p-6 pb-4 border-b border-gray-200">
                                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                                    <Info className="mr-2 h-4 w-4 text-gray-400" />
                                    Facility Details
                                </h2>
                            </div>
                            <div className="p-6 space-y-5">
                                <div className="space-y-1.5">
                                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Location Name
                                    </p>
                                    <p className="text-sm text-gray-900 font-medium">
                                        {location.name}
                                    </p>
                                </div>

                                <div className="space-y-1.5">
                                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Facility Code
                                    </p>
                                    <p className="text-sm text-gray-900 font-mono font-medium">
                                        {location.code ? (
                                            <span className="bg-gray-50 px-2 py-1 rounded-sm border border-gray-200">
                                                {location.code}
                                            </span>
                                        ) : (
                                            "—"
                                        )}
                                    </p>
                                </div>

                                <div className="space-y-1.5 pt-2 border-t border-gray-100">
                                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Description
                                    </p>
                                    {location.description ? (
                                        <div className="text-sm text-gray-700 bg-gray-50/50 p-3 rounded-sm border border-gray-100 leading-relaxed whitespace-pre-wrap">
                                            {location.description}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-gray-400 italic">
                                            No description provided.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Stock Data Table Panel */}
                    <div className="lg:col-span-8 xl:col-span-9 space-y-6">
                        <div className="rounded-sm border border-gray-200 bg-white shadow-sm flex flex-col overflow-hidden">
                            <div className="p-6 pb-4 border-b border-gray-200">
                                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                                    <PackageSearch className="mr-2 h-4 w-4 text-gray-400" />
                                    Inventory at Location
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">
                                    Current products housed and tracked at this specific facility.
                                </p>
                            </div>

                            <div className="p-0">
                                {stockError && (
                                    <div className="m-4 flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                                        <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                                        <p>{stockError}</p>
                                    </div>
                                )}
                                {!stockError ? (
                                    <>
                                        <SimpleTable
                                            data={stockData}
                                            columns={stockColumns}
                                            loading={stockLoading}
                                            loadingRowCount={4}
                                            allowSorting
                                            sortingMode="client"
                                            emptyMessage="No stock data found for this location."
                                            rowClassName="hover:bg-gray-50/50 transition-colors"
                                            tableContainerClassName="rounded-none border-0"
                                        />

                                        {stockData.length > 0 && !stockLoading ? (
                                            <div className="flex items-center justify-end gap-4 border-t border-gray-200 bg-gray-50/50 px-6 py-4 text-sm font-semibold text-gray-900">
                                                <span>Total Value Held:</span>
                                                <span className="text-lg font-bold font-mono tracking-tight text-[#004D40]">
                                                    {formatCurrency(totalLocationValue)}
                                                </span>
                                            </div>
                                        ) : null}
                                    </>
                                ) : null}{" "}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modals */}
            {location && (
                <LocationDialog
                    open={editOpen}
                    onOpenChange={setEditOpen}
                    location={location}
                    onSuccess={(nextLocation) => {
                        setLocation(nextLocation);
                        setEditOpen(false);
                    }}
                />
            )}
        </div>
    );
}
