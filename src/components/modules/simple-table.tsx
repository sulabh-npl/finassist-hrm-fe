"use client";

import * as React from "react";
import {
    type ColumnDef,
    flexRender,
    getCoreRowModel,
    getSortedRowModel,
    type OnChangeFn,
    type Row,
    type SortingState,
    useReactTable,
} from "@tanstack/react-table";
import { ArrowUpDown, ArrowUp, ArrowDown, X } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

declare module "@tanstack/react-table" {
    interface ColumnMeta<TData, TValue> {
        className?: string;
        headerClassName?: string;
        _simpleTableTypeGuard?: (data: TData, value: TValue) => void;
    }
}

export interface SimpleTableProps<TData, TValue> {
    data: TData[];
    columns: ColumnDef<TData, TValue>[];
    allowSelect?: boolean;
    onSelectionChange?: (selectedRows: TData[]) => void;
    selectedRows?: TData[];
    loading?: boolean;
    loadingRowCount?: number;
    className?: string;
    tableContainerClassName?: string;
    cellClassName?: string;
    rowClassName?: string | ((row: Row<TData>) => string);
    allowSorting?: boolean;
    sortingMode?: "none" | "client" | "server";
    sorting?: SortingState;
    onSortingChange?: OnChangeFn<SortingState>;
    emptyMessage?: string;
    onRowClick?: (row: TData) => void;
    rowClickable?: boolean;
}

export function SimpleTable<TData, TValue>({
    data,
    columns,
    allowSelect = false,
    onSelectionChange,
    loading = false,
    loadingRowCount = 5,
    className,
    tableContainerClassName,
    cellClassName,
    rowClassName,
    allowSorting = false,
    sortingMode,
    sorting: controlledSorting,
    onSortingChange,
    emptyMessage = "No results found.",
    onRowClick,
    rowClickable = false,
}: SimpleTableProps<TData, TValue>) {
    const [rowSelection, setRowSelection] = React.useState({});
    const [internalSorting, setInternalSorting] = React.useState<SortingState>([]);
    const resolvedSortingMode = sortingMode ?? (allowSorting ? "client" : "none");
    const isSortingEnabled = resolvedSortingMode !== "none" && allowSorting;
    const sorting = controlledSorting ?? internalSorting;

    const tableColumns = React.useMemo(() => {
        if (!allowSelect) return columns;

        const selectionColumn: ColumnDef<TData, TValue> = {
            id: "select",
            header: ({ table }) => (
                <div className="px-1">
                    <Checkbox
                        checked={
                            table.getIsAllPageRowsSelected()
                                ? true
                                : table.getIsSomePageRowsSelected()
                                  ? "indeterminate"
                                  : false
                        }
                        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                        aria-label="Select all"
                        className="border-gray-400 data-[state=checked]:bg-[#004D40] data-[state=checked]:border-[#004D40]"
                    />
                </div>
            ),
            cell: ({ row }) => (
                <div className="px-1">
                    <Checkbox
                        checked={row.getIsSelected()}
                        onCheckedChange={(value) => row.toggleSelected(!!value)}
                        aria-label="Select row"
                        className="border-gray-400 data-[state=checked]:bg-[#004D40] data-[state=checked]:border-[#004D40]"
                    />
                </div>
            ),
            enableSorting: false,
            enableHiding: false,
        };

        return [selectionColumn, ...columns];
    }, [columns, allowSelect]);

    const table = useReactTable({
        data,
        columns: tableColumns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: resolvedSortingMode === "client" ? getSortedRowModel() : undefined,
        manualSorting: resolvedSortingMode === "server",
        onSortingChange: onSortingChange ?? setInternalSorting,
        onRowSelectionChange: setRowSelection,
        state: {
            rowSelection,
            sorting,
        },
    });

    React.useEffect(() => {
        if (onSelectionChange) {
            const selectedRowData = table
                .getFilteredSelectedRowModel()
                .rows.map((row) => row.original);
            onSelectionChange(selectedRowData);
        }
    }, [rowSelection, onSelectionChange, table]);

    const LoadingSkeleton = () => (
        <>
            {Array.from({ length: loadingRowCount }).map((_, index) => (
                <TableRow key={index} className="border-b border-gray-100 hover:bg-transparent">
                    {tableColumns.map((_, cellIndex) => (
                        <TableCell key={cellIndex} className="py-4">
                            <Skeleton className="h-3 w-full bg-gray-200 rounded-xl" />
                        </TableCell>
                    ))}
                </TableRow>
            ))}
        </>
    );

    return (
        <div className={cn("w-full space-y-3", className)}>
            {/* Selection Info */}
            {allowSelect && table.getFilteredSelectedRowModel().rows.length > 0 && (
                <div className="flex items-center justify-between rounded bg-blue-50 border border-blue-100 px-4 py-2.5 transition-all">
                    <p className="text-sm font-medium text-blue-800">
                        {table.getFilteredSelectedRowModel().rows.length} of{" "}
                        {table.getFilteredRowModel().rows.length} row(s) selected
                    </p>
                    <button
                        onClick={() => table.resetRowSelection()}
                        className="flex items-center gap-1.5 h-7 px-2.5 text-xs font-semibold text-blue-700 hover:text-blue-900 hover:bg-blue-100/50 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    >
                        <X size={14} strokeWidth={2.5} />
                        Clear selection
                    </button>
                </div>
            )}

            {/* Table */}
            <div
                className={cn(
                    "overflow-hidden rounded-md border border-gray-300 bg-white ",
                    tableContainerClassName,
                )}
            >
                <Table>
                    <TableHeader className="bg-gray-50/80 border-b border-gray-200">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow
                                key={headerGroup.id}
                                className="hover:bg-transparent border-none"
                            >
                                {headerGroup.headers.map((header) => {
                                    const isSorted = header.column.getIsSorted();
                                    const canSort = header.column.getCanSort() && isSortingEnabled;
                                    const sortLabel =
                                        isSorted === "asc"
                                            ? "ascending"
                                            : isSorted === "desc"
                                              ? "descending"
                                              : "none";
                                    const headerContent = (
                                        <>
                                            {flexRender(
                                                header.column.columnDef.header,
                                                header.getContext(),
                                            )}
                                            {canSort && (
                                                <div className="ml-1.5 flex-shrink-0">
                                                    {isSorted === "asc" && (
                                                        <ArrowUp
                                                            size={14}
                                                            strokeWidth={2.5}
                                                            className="text-gray-900"
                                                        />
                                                    )}
                                                    {isSorted === "desc" && (
                                                        <ArrowDown
                                                            size={14}
                                                            strokeWidth={2.5}
                                                            className="text-gray-900"
                                                        />
                                                    )}
                                                    {!isSorted && (
                                                        <ArrowUpDown
                                                            size={14}
                                                            strokeWidth={2}
                                                            className="text-gray-400 group-hover:text-gray-600 transition-colors"
                                                        />
                                                    )}
                                                </div>
                                            )}
                                        </>
                                    );
                                    return (
                                        <TableHead
                                            key={header.id}
                                            className={cn(
                                                "h-10 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider",
                                                header.column.columnDef.meta?.headerClassName,
                                            )}
                                            aria-sort={canSort ? sortLabel : undefined}
                                        >
                                            {header.isPlaceholder ? null : canSort ? (
                                                <button
                                                    type="button"
                                                    className="group flex items-center w-full rounded-sm text-left transition-colors hover:text-gray-900 focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
                                                    onClick={header.column.getToggleSortingHandler()}
                                                >
                                                    {headerContent}
                                                </button>
                                            ) : (
                                                <div className="flex items-center">
                                                    {headerContent}
                                                </div>
                                            )}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <LoadingSkeleton />
                        ) : table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && "selected"}
                                    className={cn(
                                        "border-b border-gray-100 transition-colors hover:bg-gray-50/80 data-[state=selected]:bg-blue-50/30 data-[state=selected]:hover:bg-blue-50/50",
                                        rowClickable || onRowClick ? "cursor-pointer" : "",
                                        typeof rowClassName === "function"
                                            ? rowClassName(row)
                                            : rowClassName,
                                    )}
                                    onClick={() => onRowClick && onRowClick(row.original)}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell
                                            key={cell.id}
                                            className={cn(
                                                "px-4 py-2.5 text-sm text-gray-800 font-medium",
                                                cellClassName,
                                                cell.column.columnDef.meta?.className,
                                            )}
                                        >
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext(),
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={tableColumns.length}
                                    className="h-32 text-center text-sm font-medium text-gray-500"
                                >
                                    {emptyMessage}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

export function SortableHeader({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
