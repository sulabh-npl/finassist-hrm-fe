import { SimpleTable, type SimpleTableProps } from "@/components/modules/simple-table";
import { cn } from "@/lib/utils";

/**
 * Thin wrapper over SimpleTable that applies the detail-page table styling used by the
 * mockup: borderless (the card supplies the border), horizontally scrollable on small
 * screens, and a consistent row hover. Pages only need to pass `data` + `columns`.
 */
export function DetailTable<TData, TValue>({
    tableContainerClassName,
    rowClassName,
    ...props
}: SimpleTableProps<TData, TValue>) {
    return (
        <div className="overflow-x-auto">
            <SimpleTable
                {...props}
                rowClassName={rowClassName ?? "hover:bg-gray-50/50 transition-colors"}
                tableContainerClassName={cn(
                    "rounded-none border-0 [&_table]:min-w-[720px] sm:[&_table]:min-w-0",
                    tableContainerClassName,
                )}
            />
        </div>
    );
}
