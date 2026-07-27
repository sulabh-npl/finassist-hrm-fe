import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { useQuerySync } from "@/hooks/use-query-sync";
import { Button } from "@/components/ui/button";
import { SimpleTable } from "@/components/modules/simple-table";
import { useProject } from "@/providers/project-provider";
import type { Location, StockTransfer } from "@/types/inventory";
import { formatDateTime } from "@/utils/date";
import { getTransfers } from "./api";
import { getLocations } from "../locations/api";
import { exportTable, fetchAllPages } from "@/utils/export";
import { usePermissions } from "@/hooks/use-permissions";
import PaginationFooter from "@/components/modules/pagination-footer";
import ListLayout from "@/layouts/ListLayout";
import Filter from "@/components/forms/filter";

const transferQuerySchema = z.object({
    page: z.coerce.number().default(1),
    limit: z.coerce.number().default(20),
    search: z.string().default(""),
    fromLocationId: z.string().default(""),
    toLocationId: z.string().default(""),
});

type TransferQuery = z.infer<typeof transferQuerySchema>;

export default function InventoryTransfersPage() {
    const { projectId } = useProject();
    const { hasPermission } = usePermissions();

    const [transfers, setTransfers] = useState<StockTransfer[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { params, stableParams, setParams, clearParams } = useQuerySync<TransferQuery>({
        schema: transferQuerySchema,
        defaults: {
            page: 1,
            limit: 20,
            search: "",
            fromLocationId: "",
            toLocationId: "",
        },
    });

    const { page, limit } = params;

    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const basePath = `/dash/projects/${projectId}/inventory/transfers`;
    const navigate = useNavigate();

    const fetchTransfers = async () => {
        if (!projectId) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const query: any = {
                page: stableParams.page,
                limit: stableParams.limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
                ...(stableParams.fromLocationId
                    ? { fromLocationId: stableParams.fromLocationId }
                    : {}),
                ...(stableParams.toLocationId ? { toLocationId: stableParams.toLocationId } : {}),
            };

            const [transferResponse, locations] = await Promise.all([
                getTransfers(projectId, query),
                getLocations(projectId),
            ]);

            setTransfers(transferResponse.data);
            setTotal(transferResponse.pagination.total);
            setTotalPages(transferResponse.pagination.totalPages);
            setLocations(locations);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to fetch stock transfers");
            setTransfers([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchTransfers();
        }, 250);

        return () => clearTimeout(timer);
    }, [projectId, stableParams]);

    const getLocationName = (locationId?: string) => {
        if (!locationId) {
            return "-";
        }

        return locations.find((location) => location.id === locationId)?.name || locationId;
    };

    const handleExportCsv = async () => {
        if (!projectId || exporting) {
            return;
        }
        try {
            setExporting(true);
            const baseQuery = {
                page: 1,
                limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
                ...(stableParams.fromLocationId
                    ? { fromLocationId: stableParams.fromLocationId }
                    : {}),
                ...(stableParams.toLocationId ? { toLocationId: stableParams.toLocationId } : {}),
            };
            const exportTransfers = await fetchAllPages<
                StockTransfer,
                {
                    page: number;
                    limit: number;
                    search?: string;
                    fromLocationId?: string;
                    toLocationId?: string;
                }
            >((query) => getTransfers(projectId, query), baseQuery);
            exportTable({
                dataType: "stock_transfers",
                columns: [
                    { header: "Reference", value: (transfer) => transfer.name || "-" },
                    {
                        header: "From",
                        value: (transfer) => getLocationName(transfer.fromLocationId),
                    },
                    { header: "To", value: (transfer) => getLocationName(transfer.toLocationId) },
                    {
                        header: "Created At",
                        value: (transfer) => formatDateTime(String(transfer.createdAt)),
                    },
                ],
                rows: exportTransfers,
            });
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to export stock transfers");
        } finally {
            setExporting(false);
        }
    };

    const columns = useMemo<ColumnDef<StockTransfer>[]>(
        () => [
            {
                accessorKey: "reference",
                header: "Reference",
                cell: ({ row }) => (
                    <Link
                        to={`${basePath}/${row.original.id}`}
                        className="font-medium text-slate-900 underline-offset-2 hover:underline"
                    >
                        {row.original.name || "-"}
                    </Link>
                ),
            },
            {
                id: "from",
                header: "From",
                accessorFn: (transfer) => getLocationName(transfer.fromLocationId),
                cell: ({ row }) => (
                    <Link
                        to={`/dash/projects/${projectId}/inventory/locations/${row.original.fromLocationId}`}
                        className="underline-offset-2 hover:underline"
                    >
                        {getLocationName(row.original.fromLocationId)}
                    </Link>
                ),
            },
            {
                id: "to",
                header: "To",
                accessorFn: (transfer) => getLocationName(transfer.toLocationId),
                cell: ({ row }) => (
                    <Link
                        to={`/dash/projects/${projectId}/inventory/locations/${row.original.toLocationId}`}
                        className="underline-offset-2 hover:underline"
                    >
                        {getLocationName(row.original.toLocationId)}
                    </Link>
                ),
            },
            {
                accessorKey: "createdAt",
                header: "Created At",
                cell: ({ row }) => formatDateTime(String(row.original.createdAt)),
            },
            {
                id: "actions",
                header: "Actions",
                enableSorting: false,
                meta: {
                    className: "text-right",
                    headerClassName: "text-right",
                },
                cell: ({ row }) => (
                    <Button variant="ghost" size="sm" asChild>
                        <Link to={`${basePath}/${row.original.id}`}>View</Link>
                    </Button>
                ),
            },
        ],
        [basePath, locations, projectId],
    );

    return (
        <ListLayout
            title="Stock Transfers"
            subtitle="Track inter-location stock movement and references."
            onCreate={hasPermission("MANAGE_INVENTORY") ? () => navigate(`${basePath}/new`) : undefined}
            createLabel="Create Transfer"
            onExport={() => {
                void handleExportCsv();
            }}
            exportLabel={exporting ? "Exporting..." : "Export"}
            exportDisabled={loading || exporting || !projectId}
        >
            <Filter
                searchQuery={params.search}
                onSearchQueryChange={(value) => {
                    setParams({ search: value || "", page: 1 });
                }}
                additionalFilters={[
                    {
                        key: "fromLocationId",
                        title: "All source locations",
                        selectedValue: params.fromLocationId,
                        options: [
                            { label: "All source locations", value: "" },
                            ...locations.map((location) => ({
                                value: location.id,
                                label: location.name,
                            })),
                        ],
                        onChange: (value) => {
                            setParams({ fromLocationId: value || "", page: 1 });
                        },
                    },
                    {
                        key: "toLocationId",
                        title: "All destination locations",
                        selectedValue: params.toLocationId,
                        options: [
                            { label: "All destination locations", value: "" },
                            ...locations.map((location) => ({
                                value: location.id,
                                label: location.name,
                            })),
                        ],
                        onChange: (value) => {
                            setParams({ toLocationId: value || "", page: 1 });
                        },
                    },
                ]}
                clearFilters={() => {
                    clearParams();
                }}
                disabled={loading || exporting}
            />

            {error ? (
                <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            <SimpleTable
                data={transfers}
                columns={columns}
                loading={loading}
                sortingMode="client"
                emptyMessage="No stock transfers found."
            />

            <PaginationFooter
                pagination={{
                    page,
                    limit,
                    total,
                    totalPages,
                    hasPrev: page > 1,
                    hasNext: page < totalPages,
                }}
                onPageChange={(newPage) => setParams({ page: newPage })}
                onPageSizeChange={(newLimit) => setParams({ limit: newLimit, page: 1 })}
                pageSizeOptions={[10, 20, 50, 100]}
                entityName="stock transfers"
            />
        </ListLayout>
    );
}
