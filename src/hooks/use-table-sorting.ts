import type { SortingState } from "@tanstack/react-table";

export function sortRowsByState<TData extends object>(
    rows: TData[],
    sorting: SortingState,
) {
    const sort = sorting[0];

    if (!sort) {
        return rows;
    }

    return [...rows].sort((left, right) => {
        const leftValue = (left as Record<string, unknown>)[sort.id];
        const rightValue = (right as Record<string, unknown>)[sort.id];

        if (leftValue == null && rightValue == null) return 0;
        if (leftValue == null) return sort.desc ? 1 : -1;
        if (rightValue == null) return sort.desc ? -1 : 1;

        if (typeof leftValue === "number" && typeof rightValue === "number") {
            return sort.desc ? rightValue - leftValue : leftValue - rightValue;
        }

        const result = String(leftValue).localeCompare(String(rightValue), undefined, {
            numeric: true,
            sensitivity: "base",
        });

        return sort.desc ? -result : result;
    });
}
