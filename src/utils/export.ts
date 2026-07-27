import * as XLSX from "xlsx";

/** Local-date stamp in YYYY-MM-DD for export filenames. */
export function exportDateStamp(date: Date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Convert any amount-like value to a raw number rounded to 2 decimals for export.
 * No currency symbol, no thousands separators — plain numeric so Excel can sum it.
 */
export function toExportAmount(value: unknown): number {
    const num = typeof value === "number" ? value : parseFloat(String(value ?? ""));
    return Number.isFinite(num) ? Number(num.toFixed(2)) : 0;
}

export interface ExportColumn<T> {
    /** Column header shown in the sheet (match the UI table label). */
    header: string;
    /** Cell value for a row. Return a primitive; amounts should set `amount: true`. */
    value: (row: T) => string | number | boolean | null | undefined;
    /** When true, the value is coerced to a raw 2-decimal number formatted as 0.00. */
    amount?: boolean;
}

/**
 * Standard list export: writes an .xlsx named `${dataType}_${YYYY-MM-DD}.xlsx` with the
 * given columns (header row + one row per record). Amount columns are emitted as raw
 * numbers formatted to 2 decimals (no symbol/commas). This is the single entry point all
 * list pages should use so exports stay consistent.
 */
export function exportTable<T>({
    dataType,
    columns,
    rows,
    sheetName = "Data",
}: {
    dataType: string;
    columns: ExportColumn<T>[];
    rows: T[];
    sheetName?: string;
}): void {
    const header = columns.map((col) => col.header);
    const amountColIndexes = new Set(
        columns.map((col, index) => (col.amount ? index : -1)).filter((index) => index >= 0),
    );

    const aoa: (string | number | boolean)[][] = [header];
    for (const row of rows) {
        aoa.push(
            columns.map((col) => {
                if (col.amount) return toExportAmount(col.value(row));
                const raw = col.value(row);
                return raw ?? "";
            }),
        );
    }

    const worksheet = XLSX.utils.aoa_to_sheet(aoa);

    // Force amount cells to numeric with a fixed 2-decimal display format.
    const range = XLSX.utils.decode_range(worksheet["!ref"] || "A1");
    for (let r = 1; r <= range.e.r; r++) {
        for (const c of amountColIndexes) {
            const cell = worksheet[XLSX.utils.encode_cell({ r, c })];
            if (cell && typeof cell.v === "number") {
                cell.t = "n";
                cell.z = "0.00";
            }
        }
    }

    // Auto-size columns from content.
    worksheet["!cols"] = header.map((_, index) => {
        const maxLen = Math.max(
            String(header[index] ?? "").length,
            ...aoa.slice(1).map((row) => String(row[index] ?? "").length),
        );
        return { wch: Math.min(Math.max(maxLen + 2, 10), 50) };
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${dataType}_${exportDateStamp()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
}

type CsvCell = string | number | boolean | null | undefined;

type ExportCsvOptions = {
    filename: string;
    columns: string[];
    rows: CsvCell[][];
    emptyFallback?: string;
};

export function exportCsv({ filename, columns, rows, emptyFallback = "-" }: ExportCsvOptions) {
    const normalizedRows = rows.map((row) => row.map((value) => value ?? emptyFallback));
    const worksheet = XLSX.utils.aoa_to_sheet([columns, ...normalizedRows]);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Minimal shape fetchAllPages actually relies on. Kept structural so it accepts both
 * `PaginationResponse<T>` and the narrower per-module `List*Response` types.
 */
type PagedResult<TData> = {
    data?: TData[];
    pagination?: {
        hasNext?: boolean;
        totalPages?: number;
    };
};

export async function fetchAllPages<TData, TQuery extends { page?: number; limit?: number }>(
    fetchPage: (query: TQuery) => Promise<PagedResult<TData>>,
    baseQuery: TQuery,
    pageSize = 100,
): Promise<TData[]> {
    let page = 1;
    let hasNext = true;
    const allRows: TData[] = [];

    while (hasNext) {
        const response = await fetchPage({
            ...baseQuery,
            page,
            limit: pageSize,
        });
        allRows.push(...(response.data || []));
        hasNext = response.pagination?.hasNext ?? page < (response.pagination?.totalPages || 1);
        page += 1;
    }

    return allRows;
}

export function exportXlsx({
    filename,
    sheets,
}: {
    filename: string;
    sheets: { name: string; rows: any[][]; cols?: { wch: number }[] }[];
}) {
    const workbook = XLSX.utils.book_new();
    sheets.forEach((sheet) => {
        const worksheet = XLSX.utils.aoa_to_sheet(sheet.rows);
        
        // Use custom column widths if provided, otherwise auto-calculate based on content
        if (sheet.cols) {
            worksheet["!cols"] = sheet.cols;
        } else {
            const colWidths = sheet.rows.reduce((acc, row) => {
                row.forEach((val, idx) => {
                    const str = val !== null && val !== undefined ? String(val) : "";
                    // Give a slightly wider default and cap/offset for nice padding
                    const len = str.length;
                    acc[idx] = Math.max(acc[idx] || 12, len + 4);
                });
                return acc;
            }, [] as number[]);
            worksheet["!cols"] = colWidths.map((w) => ({ wch: w }));
        }

        XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name);
    });
    const xlsxBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([xlsxBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
}

