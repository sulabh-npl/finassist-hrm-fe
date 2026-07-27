import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { useQuerySync } from "@/hooks/use-query-sync";
import { SimpleTable } from "@/components/modules/simple-table";
import { useProject } from "@/providers/project-provider";

import type {
    Location,
    ProductCategory,
    SKU,
    StockBalance,
    UnitOfMeasure,
} from "@/types/inventory";

import { getAllCategories } from "../products/api";
import { getLocations, getProductStockByLocation } from "../locations/api";
import { getUnits } from "../units/api";
import { getAllSKUs } from "../products/sku.api";
import { linkClass } from "@/lib/styles";
import { exportTable } from "@/utils/export";
import { formatAmount } from "@/utils/currency";
import { usePermissions } from "@/hooks/use-permissions";
import ListLayout from "@/layouts/ListLayout";
import Filter from "@/components/forms/filter";

const formatNumber = (value: number | undefined | null, maximumFractionDigits = 3) =>
    value != null
        ? Number(value).toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits,
          })
        : "—";

const getErrorMessage = (error: any, fallback: string) => {
    return error?.response?.data?.message || fallback;
};

// Switched productId to skuId
const stockBalanceQuerySchema = z.object({
    locationId: z.string().default(""),
    skuId: z.string().default(""),
    search: z.string().default(""),
});

type StockBalanceQuery = z.infer<typeof stockBalanceQuerySchema>;

interface StockBalanceRow {
    id: string;
    skuId: string;
    skuName: string;
    productCode: string;
    productId?: string;
    categoryName: string;
    uomLabel: string;
    locationId?: string;
    locationName: string;
    quantity: number;
    rate: number;
    amount: number;
}

export default function InventoryStockBalancePage() {
    const { projectId } = useProject();
    const { hasPermission } = usePermissions();

    const { params, stableParams, setParams, clearParams } = useQuerySync<StockBalanceQuery>({
        schema: stockBalanceQuerySchema,
        defaults: { locationId: "", skuId: "", search: "" },
    });

    const [balances, setBalances] = useState<StockBalance[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [skus, setSKUs] = useState<SKU[]>([]);
    const [categories, setCategories] = useState<ProductCategory[]>([]);
    const [units, setUnits] = useState<UnitOfMeasure[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const basePath = `/dash/projects/${projectId}/inventory`;

    // Master Data Lookup Maps (Optimizes Enrichment)
    const skuMap = useMemo(() => new Map(skus.map((s) => [s.id, s])), [skus]);
    const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
    const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);

    // 1. Fetch Master Data Once
    useEffect(() => {
        if (!projectId) return;

        Promise.all([
            getLocations(projectId, {}),
            getAllSKUs(projectId, { manageStock: true }),
            getAllCategories(projectId),
            getUnits(projectId),
        ])
            .then(([allLocations, allSKUs, allCategories, allUnits]) => {
                setLocations(allLocations);
                setSKUs(allSKUs);
                setCategories(allCategories);
                setUnits(allUnits);
            })
            .catch((err) => console.error("Failed to load master data", err));
    }, [projectId]);

    // 2. Fetch Balances when Filters Change
    useEffect(() => {
        if (!projectId) return;

        const loadBalances = async () => {
            try {
                setLoading(true);
                setError(null);

                // Sending skuId to the backend instead of productId
                const data = await getProductStockByLocation(projectId, {
                    ...(stableParams.locationId ? { locationId: stableParams.locationId } : {}),
                    ...(stableParams.skuId ? { skuId: stableParams.skuId } : {}),
                    includeProductDetails: true,
                    includeLocationDetails: true,
                });

                setBalances(data);
            } catch (err) {
                setError(getErrorMessage(err, "Failed to fetch stock balances."));
                setBalances([]);
            } finally {
                setLoading(false);
            }
        };

        const timer = setTimeout(() => void loadBalances(), 250);
        return () => clearTimeout(timer);
    }, [projectId, stableParams.locationId, stableParams.skuId]);

    // 3. Enrich & Filter Data locally (Mainly for text search)
    const filteredBalances = useMemo<StockBalanceRow[]>(() => {
        const normalizedSearch = stableParams.search.trim().toLowerCase();

        return balances
            .map((row) => {
                const sku = row.sku || skuMap.get(row.skuId);
                const category =
                    sku?.product?.category ||
                    (sku?.product?.categoryId
                        ? categoryMap.get(sku.product.categoryId)
                        : undefined);
                const unit =
                    sku?.product?.unitOfMeasure ||
                    (sku?.product?.unitOfMeasureId
                        ? unitMap.get(sku.product.unitOfMeasureId)
                        : undefined);

                const quantity = Number(row.quantity || 0);
                const rate = Number(row.unitCost || 0);

                return {
                    id: row.id,
                    skuId: row.skuId, // Exposing skuId for the filter below
                    skuName: sku?.name || "-",
                    productCode: sku?.product?.code || "",
                    productId: sku?.productId,
                    categoryName: category?.name || "-",
                    uomLabel: unit?.name || unit?.symbol || "-",
                    locationId: row.locationId || row.location?.id,
                    locationName: row.location?.name || "-",
                    quantity,
                    rate,
                    amount: quantity * rate,
                };
            })
            .filter((row) => {
                // Strict client-side guarantees (optional, but good for UI consistency)
                if (stableParams.locationId && row.locationId !== stableParams.locationId)
                    return false;
                if (stableParams.skuId && row.skuId !== stableParams.skuId) return false;

                // The main reason we local-filter: Text Search
                if (!normalizedSearch) return true;

                return [
                    row.skuName,
                    row.productCode,
                    row.categoryName,
                    row.uomLabel,
                    row.locationName,
                ].some((val) => val && val.toLowerCase().includes(normalizedSearch));
            })
            .sort((a, b) => a.skuName.localeCompare(b.skuName));
    }, [balances, skuMap, categoryMap, unitMap, stableParams]);

    const handleExportCsv = () => {
        exportTable({
            dataType: "stock_in_hand",
            columns: [
                {
                    header: "Product / Goods",
                    value: (row) =>
                        row.productCode ? `${row.skuName} (${row.productCode})` : row.skuName,
                },
                { header: "Category", value: (row) => row.categoryName },
                { header: "Location", value: (row) => row.locationName },
                { header: "Qty", value: (row) => row.quantity },
                { header: "UOM", value: (row) => row.uomLabel },
                { header: "Avg Rate", value: (row) => row.rate, amount: true },
                { header: "Total Value", value: (row) => row.amount, amount: true },
            ],
            rows: filteredBalances,
        });
    };

    const columns = useMemo<ColumnDef<StockBalanceRow>[]>(
        () => [
            {
                accessorKey: "skuName",
                header: "Product / Goods",
                meta: {
                    className:
                        "min-w-[420px] border-r border-slate-100 py-3.5 px-4 font-semibold text-[13px]",
                    headerClassName:
                        "h-12 min-w-[420px] border-r border-slate-200 font-bold text-slate-800",
                },
                cell: ({ row }) =>
                    hasPermission("VIEW_PRODUCTS") ? (
                        <Link
                            to={`${basePath}/products/${row.original.productId}`}
                            className={linkClass}
                        >
                            {row.original.productCode
                                ? `${row.original.skuName} (${row.original.productCode})`
                                : row.original.skuName}
                        </Link>
                    ) : (
                        row.original.skuName
                    ),
            },
            {
                accessorKey: "categoryName",
                header: "Category",
                meta: {
                    className:
                        "min-w-[160px] border-r border-slate-100 py-3.5 px-4 text-slate-600 text-[13px]",
                    headerClassName:
                        "h-12 min-w-[160px] border-r border-slate-200 font-bold text-slate-800",
                },
            },
            {
                accessorKey: "locationName",
                header: "Location",
                meta: {
                    className:
                        "min-w-[160px] border-r border-slate-100 py-3.5 px-4 text-slate-600 text-[13px]",
                    headerClassName:
                        "h-12 min-w-[160px] border-r border-slate-200 font-bold text-slate-800",
                },
            },
            {
                accessorKey: "quantity",
                header: "Qty",
                meta: {
                    className:
                        "min-w-[90px] border-r border-slate-100 py-3.5 px-4 text-right tabular-nums text-slate-900 font-bold text-[13px]",
                    headerClassName:
                        "h-12 min-w-[90px] border-r border-slate-200 text-right font-bold text-slate-800",
                },
                cell: ({ row }) => formatNumber(row.original.quantity),
            },
            {
                accessorKey: "uomLabel",
                header: "UOM",
                meta: {
                    className:
                        "min-w-[90px] border-r border-slate-100 py-3.5 px-4 text-right text-slate-500 text-[13px]",
                    headerClassName:
                        "h-12 min-w-[90px] border-r border-slate-200 text-right font-bold text-slate-800",
                },
            },
            {
                accessorKey: "rate",
                header: "Avg Rate",
                meta: {
                    className:
                        "min-w-[110px] border-r border-slate-100 py-3.5 px-4 text-right tabular-nums text-slate-600 text-[13px]",
                    headerClassName:
                        "h-12 min-w-[110px] border-r border-slate-200 text-right font-bold text-slate-800",
                },
                cell: ({ row }) => formatNumber(row.original.rate),
            },
            {
                accessorKey: "amount",
                header: "Total Value",
                meta: {
                    className:
                        "min-w-[120px] bg-blue-50/30 py-3.5 px-4 text-right tabular-nums text-blue-900 font-bold text-[13px]",
                    headerClassName: "h-12 min-w-[120px] text-right font-bold text-slate-800",
                },
                cell: ({ row }) => formatAmount(row.original.amount),
            },
        ],
        [basePath, hasPermission],
    );

    return (
        <ListLayout
            title="Stock In Hand"
            subtitle="Real-time overview of quantities, unit rates, and total valuation."
            onExport={handleExportCsv}
            exportLabel={loading ? "Loading..." : "Export"}
            exportDisabled={loading || filteredBalances.length === 0}
        >
            <Filter
                searchQuery={params.search}
                onSearchQueryChange={(value) => {
                    setParams({ search: value || "" });
                }}
                selectedLocationId={params.locationId}
                locations={locations}
                onLocationChange={(value) => {
                    setParams({ locationId: value || "" });
                }}
                selectedSKUId={params.skuId}
                skus={skus}
                onSKUChange={(value) => {
                    setParams({ skuId: value || "" });
                }}
                clearFilters={() => {
                    clearParams();
                }}
                disabled={loading}
            />

            {error ? (
                <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            <SimpleTable
                data={filteredBalances}
                columns={columns}
                loading={loading}
                loadingRowCount={8}
                sortingMode="client"
                emptyMessage="No stock balance found. Adjust your filters or search terms."
                rowClassName="group hover:bg-slate-50/80"
            />
        </ListLayout>
    );
}
