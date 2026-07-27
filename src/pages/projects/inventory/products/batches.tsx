import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { useQuerySync } from "@/hooks/use-query-sync";
import { usePermissions } from "@/hooks/use-permissions";
import { useProject } from "@/providers/project-provider";
import { getAllBatches, type GetAllBatchesInput } from "./api";
import { getAllSKUs } from "./sku.api";
import { getLocations } from "../locations/api";
import { BatchDialog } from "./batch-dialog";
import type { SKUBatch, SKU, Location } from "@/types/inventory";
import type { PaginationInfo } from "@/types/utils";
import { SimpleTable } from "@/components/modules/simple-table";
import PaginationFooter from "@/components/modules/pagination-footer";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/utils/date";
import { formatAmount } from "@/utils/currency";
import ListLayout from "@/layouts/ListLayout";
import Filter from "@/components/forms/filter";
import { exportTable, fetchAllPages } from "@/utils/export";

const DEFAULT_PAGINATION: PaginationInfo = {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
};

const batchQuerySchema = z.object({
    page: z.coerce.number().default(1),
    limit: z.coerce.number().default(20),
    search: z.string().default(""),
    skuId: z.string().default(""),
    locationId: z.string().default(""),
    isActive: z.string().default(""),
});

type BatchQuery = z.infer<typeof batchQuerySchema>;

export default function BatchesPage() {
    const { projectId } = useProject();
    const { hasPermission } = usePermissions();

    const { params, stableParams, setParams, clearParams } = useQuerySync<BatchQuery>({
        schema: batchQuerySchema,
        defaults: {
            page: 1,
            limit: 20,
            search: "",
            skuId: "",
            locationId: "",
            isActive: "",
        },
    });

    const [batches, setBatches] = useState<SKUBatch[]>([]);
    const [paginationInfo, setPaginationInfo] = useState<PaginationInfo>(DEFAULT_PAGINATION);
    const [skus, setSkus] = useState<SKU[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [optionsLoading, setOptionsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedBatch, setSelectedBatch] = useState<SKUBatch | undefined>(undefined);

    // Fetch master data (SKUs and Locations)
    useEffect(() => {
        const loadOptions = async () => {
            if (!projectId) return;
            try {
                setOptionsLoading(true);
                const [skusData, locationsData] = await Promise.all([
                    getAllSKUs(projectId),
                    getLocations(projectId),
                ]);
                setSkus(skusData || []);
                setLocations(locationsData || []);
            } catch (err) {
                console.error("Failed to load options data:", err);
            } finally {
                setOptionsLoading(false);
            }
        };
        void loadOptions();
    }, [projectId]);

    const fetchBatchesData = useCallback(async () => {
        if (!projectId) return;
        try {
            setLoading(true);
            setError(null);

            const queryInput = {
                page: stableParams.page,
                limit: stableParams.limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
                ...(stableParams.skuId ? { skuId: stableParams.skuId } : {}),
                ...(stableParams.locationId ? { locationId: stableParams.locationId } : {}),
                ...(stableParams.isActive !== ""
                    ? { isActive: stableParams.isActive === "true" }
                    : {}),
            };

            const response = await getAllBatches(projectId, queryInput as GetAllBatchesInput);
            setBatches(response.data || []);
            setPaginationInfo(response.pagination || DEFAULT_PAGINATION);
        } catch (err) {
            console.error("Error fetching batches:", err);
            setError("Unable to load product batches.");
            setBatches([]);
        } finally {
            setLoading(false);
        }
    }, [projectId, stableParams]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchBatchesData();
        }, 200);
        return () => clearTimeout(timer);
    }, [fetchBatchesData]);

    const handleEdit = useCallback((batch: SKUBatch) => {
        setSelectedBatch(batch);
        setDialogOpen(true);
    }, []);

    const handleExport = async () => {
        if (!projectId || exporting) {
            return;
        }

        try {
            setExporting(true);
            const baseQuery = {
                page: 1,
                limit: stableParams.limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
                ...(stableParams.skuId ? { skuId: stableParams.skuId } : {}),
                ...(stableParams.locationId ? { locationId: stableParams.locationId } : {}),
                ...(stableParams.isActive !== ""
                    ? { isActive: stableParams.isActive === "true" }
                    : {}),
            } as GetAllBatchesInput;

            const exportBatches = await fetchAllPages(
                (query) => getAllBatches(projectId, query),
                baseQuery,
            );

            exportTable({
                dataType: "batches",
                columns: [
                    { header: "Batch Number", value: (batch) => batch.batchNumber || "-" },
                    { header: "SKU / Product", value: (batch) => batch.sku?.name || "-" },
                    {
                        header: "Manufacture Date",
                        value: (batch) =>
                            batch.manufactureDate ? formatDate(batch.manufactureDate) : "-",
                    },
                    {
                        header: "Expiry Date",
                        value: (batch) => (batch.expiryDate ? formatDate(batch.expiryDate) : "-"),
                    },
                    { header: "Unit Cost", value: (batch) => batch.unitCost || 0, amount: true },
                    {
                        header: "Original Qty",
                        value: (batch) => batch.originalQuantity ?? 0,
                    },
                    {
                        header: "Current Qty",
                        value: (batch) => batch.remainingQuantity ?? 0,
                    },
                    {
                        header: "Status",
                        value: (batch) => (batch.remainingQuantity > 0 ? "In Stock" : "Empty"),
                    },
                    { header: "Created At", value: (batch) => formatDate(batch.createdAt) },
                ],
                rows: exportBatches,
            });
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to export batches.");
        } finally {
            setExporting(false);
        }
    };

    const columns = useMemo<ColumnDef<SKUBatch>[]>(
        () => [
            {
                accessorKey: "batchNumber",
                header: "Batch Number",
                cell: ({ row }) => row.original.batchNumber || "-",
            },
            {
                id: "sku",
                header: "SKU / Product",
                accessorFn: (batch) => batch.sku?.name || "-",
                cell: ({ row }) => {
                    const sku = row.original.sku;
                    if (!sku) {
                        return "-";
                    }

                    const productId = sku.product?.id ?? sku.productId;
                    if (!productId) {
                        return `${sku.name} (${sku.code})`;
                    }

                    return (
                        <Link
                            to={`/dash/projects/${projectId}/inventory/products/${productId}`}
                            className="font-medium text-slate-900 underline-offset-2 hover:underline"
                        >
                            {sku.name} ({sku.code})
                        </Link>
                    );
                },
            },
            {
                accessorKey: "description",
                header: "Description",
                cell: ({ row }) => row.original.description || "-",
            },
            {
                accessorKey: "manufactureDate",
                header: "Manufacture Date",
                cell: ({ row }) =>
                    row.original.manufactureDate ? formatDate(row.original.manufactureDate) : "-",
            },
            {
                accessorKey: "expiryDate",
                header: "Expiry Date",
                cell: ({ row }) =>
                    row.original.expiryDate ? formatDate(row.original.expiryDate) : "-",
            },
            {
                accessorKey: "unitCost",
                header: "Unit Cost",
                meta: {
                    className: "text-right",
                    headerClassName: "text-right",
                },
                cell: ({ row }) => formatAmount(row.original.unitCost || 0),
            },
            {
                accessorKey: "originalQuantity",
                header: "Original Qty",
                meta: {
                    className: "text-right",
                    headerClassName: "text-right",
                },
                cell: ({ row }) => row.original.originalQuantity?.toLocaleString() ?? "0",
            },
            {
                accessorKey: "remainingQuantity",
                header: "Current Qty",
                meta: {
                    className: "text-right",
                    headerClassName: "text-right",
                },
                cell: ({ row }) => row.original.remainingQuantity?.toLocaleString() ?? "0",
            },

            {
                accessorKey: "createdAt",
                header: "Created At",
                cell: ({ row }) =>
                    row.original.createdAt ? formatDate(row.original.createdAt) : "-",
            },
            {
                id: "actions",
                header: "Actions",
                enableSorting: false,
                meta: {
                    className: "text-right",
                    headerClassName: "text-right",
                },
                cell: ({ row }) =>
                    hasPermission("MANAGE_PRODUCTS") ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={(event) => {
                                event.stopPropagation();
                                handleEdit(row.original);
                            }}
                        >
                            Edit
                        </Button>
                    ) : null,
            },
        ],
        [projectId, handleEdit, hasPermission],
    );

    return (
        <ListLayout
            title="Batches"
            subtitle="Track, monitor, and manage product inventory batches and expiry dates."
            onExport={handleExport}
            exportDisabled={exporting}
        >
            <BatchDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                batch={selectedBatch}
                onSuccess={() => {
                    void fetchBatchesData();
                }}
            />

            <Filter
                searchQuery={params.search}
                onSearchQueryChange={(value) => setParams({ search: value || "", page: 1 })}
                selectedSKUId={params.skuId}
                skus={skus}
                onSKUChange={(value) => {
                    setParams({ skuId: value || "", page: 1 });
                }}
                selectedLocationId={params.locationId}
                locations={locations}
                onLocationChange={(value) => {
                    setParams({ locationId: value || "", page: 1 });
                }}
                additionalFilters={[
                    {
                        key: "isActive",
                        title: "All Statuses",
                        selectedValue: params.isActive,
                        options: [
                            { label: "All Statuses", value: "" },
                            { label: "Active", value: "true" },
                            { label: "Inactive", value: "false" },
                        ],
                        onChange: (value) => {
                            setParams({ isActive: value || "", page: 1 });
                        },
                    },
                ]}
                clearFilters={() => {
                    clearParams();
                }}
                disabled={loading || optionsLoading}
            />

            {error ? (
                <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            <SimpleTable
                data={batches}
                columns={columns}
                loading={loading}
                sortingMode="client"
                emptyMessage="No batches found for the selected criteria."
            />

            <PaginationFooter
                pageSizeOptions={[20, 50, 100]}
                onPageSizeChange={(limit) => setParams({ limit, page: 1 })}
                pagination={paginationInfo}
                onPageChange={(newPage) => setParams({ page: newPage })}
                entityName="Batches"
            />
        </ListLayout>
    );
}
