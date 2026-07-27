import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import { useProject } from "@/providers/project-provider";
import { getInstanceLedger } from "../api";
import type { InstanceLedgerEntry } from "@/types/inventory";
import type { PaginationInfo } from "@/types/utils";
import { SimpleTable } from "@/components/modules/simple-table";
import PaginationFooter from "@/components/modules/pagination-footer";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatAmount } from "@/utils/currency";
import { formatDate } from "@/utils/date";

const EMPTY_PAGINATION: PaginationInfo = {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasPrev: false,
    hasNext: false,
};

interface InstanceLedgerProps {
    productId: string;
}

export function InstanceLedger({ productId }: InstanceLedgerProps) {
    const { projectId } = useProject();
    const [, setSearchParams] = useSearchParams();
    const [entries, setEntries] = useState<InstanceLedgerEntry[]>([]);
    const [pagination, setPagination] = useState<PaginationInfo>(EMPTY_PAGINATION);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
        return () => window.clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        setPage(1);
    }, [debouncedSearch]);

    useEffect(() => {
        if (!projectId) return;
        setLoading(true);
        getInstanceLedger(projectId, {
            page,
            limit: 20,
            productId,
            search: debouncedSearch || undefined,
        })
            .then((response) => {
                setEntries(response.data);
                setPagination(response.pagination);
            })
            .catch((error) => console.error("Error fetching instance ledger:", error))
            .finally(() => setLoading(false));
    }, [projectId, productId, page, debouncedSearch]);

    const openSerialHistory = useCallback(
        (instanceId: string) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set("serial", instanceId);
                return next;
            });
        },
        [setSearchParams],
    );

    const columns = useMemo<ColumnDef<InstanceLedgerEntry>[]>(
        () => [
            {
                accessorKey: "serialNumber",
                header: "Serial Number",
                cell: ({ row }) => (
                    <button
                        type="button"
                        onClick={() => openSerialHistory(row.original.instanceId)}
                        className="text-blue-600 hover:underline text-sm font-medium"
                    >
                        {row.original.serialNumber}
                    </button>
                ),
            },
            {
                accessorKey: "sku",
                header: "SKU",
                cell: ({ row }) => row.original.sku?.name || "-",
            },
            {
                id: "status",
                header: "Status",
                cell: ({ row }) => (
                    <Badge variant={row.original.inInventory ? "secondary" : "outline"}>
                        {row.original.inInventory ? "In Inventory" : "Not in Inventory"}
                    </Badge>
                ),
            },
            {
                id: "lastPurchase",
                header: "Last Purchased Via",
                cell: ({ row }) => {
                    const purchase = row.original.lastPurchase;
                    if (!purchase) return "-";
                    return (
                        <div className="flex flex-col text-sm">
                            <span>{purchase.reference || "-"}</span>
                            {purchase.date ? (
                                <span className="text-gray-500 text-xs">
                                    {formatDate(purchase.date)}
                                </span>
                            ) : null}
                        </div>
                    );
                },
            },
            {
                id: "lastPurchaseRate",
                header: "Latest Purchase Rate",
                cell: ({ row }) =>
                    row.original.lastPurchase ? formatAmount(row.original.lastPurchase.rate) : "-",
            },
            {
                id: "lastSale",
                header: "Last Sold Via",
                cell: ({ row }) => {
                    const sale = row.original.lastSale;
                    if (!sale) return "-";
                    return (
                        <div className="flex flex-col text-sm">
                            <span>{sale.reference || "-"}</span>
                            {sale.date ? (
                                <span className="text-gray-500 text-xs">
                                    {formatDate(sale.date)}
                                </span>
                            ) : null}
                        </div>
                    );
                },
            },
            {
                id: "lastSaleRate",
                header: "Latest Selling Rate",
                cell: ({ row }) =>
                    row.original.lastSale ? formatAmount(row.original.lastSale.rate) : "-",
            },
        ],
        [openSerialHistory],
    );

    return (
        <div className="space-y-4">
            <div className="relative max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search serial number..."
                    className="pl-9"
                />
            </div>

            {loading ? (
                <p className="text-sm text-gray-500">Loading...</p>
            ) : (
                <SimpleTable
                    data={entries}
                    columns={columns}
                    emptyMessage="No serialized instances found for this product."
                />
            )}

            <PaginationFooter
                pagination={pagination}
                onPageChange={setPage}
                entityName="serial numbers"
            />
        </div>
    );
}
