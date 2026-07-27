import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BsThreeDots } from "react-icons/bs";
import {
    Printer,
    Download,
    ArrowLeft,
    AlertCircle,
    FileText,
    Calendar,
    MapPin,
    List,
} from "lucide-react";
import { useProject } from "@/providers/project-provider";
import type { StockTransfer, StockTransferLine } from "@/types/inventory";
import { formatDateTime } from "@/utils/date";
import { getTransferById } from "./api";
import { printStockTransfer } from "@/utils/print/stock-transfer";
import { Skeleton } from "@/components/ui/skeleton";
import { SimpleTable } from "@/components/modules/simple-table";
import type { ColumnDef } from "@tanstack/react-table";

export default function InventoryTransferDetailPage() {
    const { projectId, project } = useProject();
    const { transferId } = useParams();

    const [transfer, setTransfer] = useState<StockTransfer | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const listPath = `/dash/projects/${projectId}/inventory/transfers`;

    const itemColumns = useMemo<ColumnDef<StockTransferLine>[]>(
        () => [
            {
                id: "product",
                accessorFn: (item) => item.sku?.name || "-",
                header: "Product",
                enableSorting: false,
                cell: ({ row }) => (
                    <Link
                        to={`/dash/projects/${projectId}/inventory/products/${row.original.sku?.productId}`}
                        className="text-gray-900 hover:text-[#004D40] transition-colors"
                    >
                        {row.original.sku ? row.original.sku.name : "-"}
                    </Link>
                ),
                meta: {
                    className: "text-sm font-medium text-gray-900 px-6 py-4",
                    headerClassName: "h-10 text-xs font-semibold text-gray-500 px-6",
                },
            },
            {
                accessorKey: "quantity",
                header: "Quantity",
                enableSorting: false,
                cell: ({ row }) => row.original.quantity,
                meta: {
                    className: "text-right text-sm font-mono text-gray-900 px-6 py-4",
                    headerClassName: "h-10 text-right text-xs font-semibold text-gray-500 px-6",
                },
            },
        ],
        [projectId],
    );

    useEffect(() => {
        const loadTransfer = async () => {
            if (!projectId || !transferId) {
                return;
            }

            try {
                setLoading(true);
                setError(null);

                const transferData = await getTransferById(projectId, transferId);
                setTransfer(transferData);
            } catch (err: any) {
                setError(err?.response?.data?.message || "Failed to fetch stock transfer");
                setTransfer(null);
            } finally {
                setLoading(false);
            }
        };

        void loadTransfer();
    }, [projectId, transferId]);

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
                        <div className="lg:col-span-8 space-y-6">
                            <Skeleton className="h-[350px] rounded-sm" />
                        </div>
                        <div className="lg:col-span-4 space-y-6">
                            <Skeleton className="h-[300px] rounded-sm" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!loading && !transfer && !error) {
        return (
            <div className="space-y-6 pb-12 p-8">
                <Link
                    to={listPath}
                    className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Transfers
                </Link>
                <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-gray-300 bg-gray-50 py-16 px-4 text-center">
                    <FileText className="h-10 w-10 text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900">Transfer Not Found</h3>
                    <p className="mt-1 text-sm text-gray-500 max-w-sm">
                        The stock transfer you are looking for does not exist or has been removed.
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
                    Back to Transfers
                </Link>

                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between border-b border-gray-200 pb-6">
                    <div>
                        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 mb-3 flex items-center gap-3">
                            {transfer?.name}
                        </h1>
                        <p className="text-sm text-gray-500 mt-1">{transfer?.description || ""}</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    className="h-9 w-9 p-0 rounded-sm bg-white border-gray-200 shadow-sm"
                                >
                                    <BsThreeDots className="h-4 w-4 text-gray-600 rotate-90" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 rounded-sm">
                                <DropdownMenuGroup>
                                    <DropdownMenuItem
                                        onClick={() =>
                                            printStockTransfer(transfer!, project!, false)
                                        }
                                        className="cursor-pointer"
                                    >
                                        <Printer className="mr-2 h-4 w-4 text-gray-500" />
                                        Print Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() =>
                                            printStockTransfer(transfer!, project!, true)
                                        }
                                        className="cursor-pointer"
                                    >
                                        <Download className="mr-2 h-4 w-4 text-gray-500" />
                                        Download PDF
                                    </DropdownMenuItem>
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

            {transfer && (
                <div className="grid gap-6 lg:grid-cols-12 items-start">
                    {/* Main Content Area: Tables (lg:col-span-8) */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Items Table Card */}
                        <div className="rounded-sm border border-gray-200 bg-white shadow-sm flex flex-col overflow-hidden">
                            <div className="p-6 pb-4 border-b border-gray-200">
                                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                                    <List className="mr-2 h-4 w-4 text-gray-400" />
                                    Transfer Items
                                </h2>
                            </div>
                            <div className="overflow-x-auto">
                                <SimpleTable
                                    data={transfer.lines || []}
                                    columns={itemColumns}
                                    emptyMessage="No items found."
                                    rowClassName="hover:bg-gray-50/50 transition-colors"
                                    tableContainerClassName="rounded-none border-0"
                                />
                            </div>
                        </div>

                        {/* Note / Reason Section */}
                        {(transfer.description || transfer.reason) && (
                            <div className="rounded-sm border border-gray-200 bg-white shadow-sm flex flex-col">
                                <div className="p-6 pb-4 border-b border-gray-200">
                                    <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                                        <FileText className="mr-2 h-4 w-4 text-gray-400" />
                                        Transfer Documentation Notes
                                    </h2>
                                </div>
                                <div className="p-6">
                                    <div className="text-sm text-gray-700 bg-amber-50 p-4 rounded-sm border border-amber-100/50 leading-relaxed whitespace-pre-wrap min-h-[80px]">
                                        {transfer.description || transfer.reason}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Sidebar Area: Metadata Details (lg:col-span-4) */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Document Details Panel */}
                        <div className="rounded-sm border border-gray-200 bg-white shadow-sm flex flex-col">
                            <div className="p-6">
                                <h2 className="text-lg font-semibold text-gray-900 pb-4 border-b border-gray-200 flex items-center">
                                    <FileText className="mr-2 h-4 w-4 text-gray-400" />
                                    Transfer Summary
                                </h2>

                                <div className="mt-6 space-y-5">
                                    <div className="space-y-1.5">
                                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Reference Code
                                        </p>
                                        <p className="text-sm text-gray-900 font-mono font-bold">
                                            {transfer.name ? (
                                                <span className="bg-gray-50 px-2 py-1 rounded-sm border border-gray-200">
                                                    {transfer.name}
                                                </span>
                                            ) : (
                                                "—"
                                            )}
                                        </p>
                                    </div>

                                    <div className="space-y-1.5">
                                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                            <Calendar className="h-3.5 w-3.5" /> Transfer Date
                                        </p>
                                        <p className="text-sm text-gray-900 font-medium">
                                            {formatDateTime(
                                                String(transfer.createdAt || transfer.createdAt),
                                            )}
                                        </p>
                                    </div>

                                    <div className="space-y-1.5 pt-4 border-t border-gray-100">
                                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                            <MapPin className="h-3.5 w-3.5 text-red-500" /> From
                                            Location
                                        </p>
                                        {transfer.fromLocation ? (
                                            <Link
                                                to={`/dash/projects/${projectId}/inventory/locations/${transfer.fromLocation.id}`}
                                                className="text-sm font-medium text-[#004D40] hover:underline"
                                            >
                                                {transfer.fromLocation.name}
                                            </Link>
                                        ) : (
                                            <p className="text-sm text-gray-900 font-medium">—</p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                            <MapPin className="h-3.5 w-3.5 text-emerald-500" /> To
                                            Location
                                        </p>
                                        {transfer.toLocation ? (
                                            <Link
                                                to={`/dash/projects/${projectId}/inventory/locations/${transfer.toLocation.id}`}
                                                className="text-sm font-medium text-[#004D40] hover:underline"
                                            >
                                                {transfer.toLocation.name}
                                            </Link>
                                        ) : (
                                            <p className="text-sm text-gray-900 font-medium">—</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
