import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { useQuerySync } from "@/hooks/use-query-sync";
import { usePermissions } from "@/hooks/use-permissions";
import { useProject } from "@/providers/project-provider";
import { getAllInstances, type GetAllInstancesInput } from "./api";
import { getAllSKUs } from "./sku.api";
import { getLocations } from "../locations/api";
import { InstanceDialog } from "./instance-dialog";
import type { SKUInstance, SKU, Location } from "@/types/inventory";
import type { PaginationInfo } from "@/types/utils";
import { SimpleTable } from "@/components/modules/simple-table";
import PaginationFooter from "@/components/modules/pagination-footer";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/utils/date";
import { formatAmount } from "@/utils/currency";
import { EnumBadge } from "@/components/modules/enum-badge";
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

const instanceQuerySchema = z.object({
    page: z.coerce.number().default(1),
    limit: z.coerce.number().default(20),
    search: z.string().default(""),
    skuId: z.string().default(""),
    locationId: z.string().default(""),
    isActive: z.string().default(""),
});

type InstanceQuery = z.infer<typeof instanceQuerySchema>;

export default function InstancesPage() {
    const { projectId } = useProject();
    const { hasPermission } = usePermissions();

    const { params, stableParams, setParams, clearParams } = useQuerySync<InstanceQuery>({
        schema: instanceQuerySchema,
        defaults: {
            page: 1,
            limit: 20,
            search: "",
            skuId: "",
            locationId: "",
            isActive: "",
        },
    });

    const [instances, setInstances] = useState<SKUInstance[]>([]);
    const [paginationInfo, setPaginationInfo] = useState<PaginationInfo>(DEFAULT_PAGINATION);
    const [skus, setSkus] = useState<SKU[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [optionsLoading, setOptionsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedInstance, setSelectedInstance] = useState<SKUInstance | undefined>(undefined);

    // Fetch master data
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

    const fetchInstancesData = useCallback(async () => {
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

            const response = await getAllInstances(projectId, queryInput as GetAllInstancesInput);
            setInstances(response.data || []);
            setPaginationInfo(response.pagination || DEFAULT_PAGINATION);
        } catch (err) {
            console.error("Error fetching instances:", err);
            setError("Unable to load product instances.");
            setInstances([]);
        } finally {
            setLoading(false);
        }
    }, [projectId, stableParams]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchInstancesData();
        }, 200);
        return () => clearTimeout(timer);
    }, [fetchInstancesData]);

    const handleEdit = useCallback((instance: SKUInstance) => {
        setSelectedInstance(instance);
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
            } as GetAllInstancesInput;

            const exportInstances = await fetchAllPages(
                (query) => getAllInstances(projectId, query),
                baseQuery,
            );

            exportTable({
                dataType: "instances",
                columns: [
                    {
                        header: "Serial Number",
                        value: (instance) => instance.serialNumber || "-",
                    },
                    { header: "SKU", value: (instance) => instance.sku?.name || "-" },
                    {
                        header: "Batch Number",
                        value: (instance) => instance.batch?.batchNumber || "-",
                    },
                    {
                        header: "Unit Cost",
                        value: (instance) => instance.unitCost || 0,
                        amount: true,
                    },
                    {
                        header: "Original Qty",
                        value: (instance) => instance.originalQuantity ?? 0,
                    },
                    {
                        header: "Current Qty",
                        value: (instance) => instance.remainingQuantity ?? 0,
                    },
                    {
                        header: "Status",
                        value: (instance) =>
                            instance.remainingQuantity > 0 ? "In Stock" : "Empty",
                    },
                    { header: "Created At", value: (instance) => formatDate(instance.createdAt) },
                ],
                rows: exportInstances,
            });
        } catch {
            setError("Failed to export instances.");
        } finally {
            setExporting(false);
        }
    };

    const columns = useMemo<ColumnDef<SKUInstance>[]>(
        () => [
            {
                accessorKey: "serialNumber",
                header: "Serial Number",
                cell: ({ row }) => row.original.serialNumber || "-",
            },
            {
                id: "sku",
                header: "SKU",
                accessorFn: (instance) => instance.sku?.name || "-",
                cell: ({ row }) => {
                    const sku = row.original.sku;
                    if (!sku) {
                        return "-";
                    }

                    const productId = sku.product?.id ?? sku.productId;
                    if (!productId) {
                        return `${sku.name}`;
                    }

                    return (
                        <Link
                            to={`/dash/projects/${projectId}/inventory/products/${productId}`}
                            className="font-medium text-slate-900 underline-offset-2 hover:underline"
                        >
                            {sku.name}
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
                id: "batchNumber",
                header: "Batch Number",
                accessorFn: (instance) => instance.batch?.batchNumber || "-",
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
                id: "status",
                header: "Status",
                enableSorting: false,
                accessorFn: (instance) => instance.remainingQuantity > 0,
                cell: ({ row }) => (
                    <EnumBadge
                        type="Boolean"
                        value={row.original.remainingQuantity > 0}
                        label={row.original.remainingQuantity > 0 ? "Available" : "Sold"}
                    />
                ),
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
            title="Instances"
            subtitle="Track, monitor, and manage unique serialized instances of inventory products."
            onExport={handleExport}
            exportDisabled={exporting}
        >
            <InstanceDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                instance={selectedInstance}
                onSuccess={() => {
                    void fetchInstancesData();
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
                data={instances}
                columns={columns}
                loading={loading}
                sortingMode="client"
                emptyMessage="No instances found for the selected criteria."
            />

            <PaginationFooter
                pageSizeOptions={[20, 50, 100]}
                onPageSizeChange={(limit) => setParams({ limit, page: 1 })}
                pagination={paginationInfo}
                onPageChange={(newPage) => setParams({ page: newPage })}
                entityName="Instances"
            />
        </ListLayout>
    );
}
