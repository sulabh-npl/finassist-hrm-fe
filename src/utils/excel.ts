import * as XLSX from "xlsx";

type ExcelCell = string | number | boolean | null | undefined;

type DownloadExcelOptions = {
    filename: string;
    sheetName: string;
    rows: ExcelCell[][];
};

export function downloadExcelFile({ filename, sheetName, rows }: DownloadExcelOptions) {
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(rows.map((row) => row.map((cell) => cell ?? "")));

    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    const fileData = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([fileData], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
