import type { StockTransfer } from "@/types/inventory";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import { formatAmount } from "../currency";
import type { UserOptions } from "jspdf-autotable";

export const printStockTransfer = (
    transfer: StockTransfer,
    project?: Project,
    isDownload: boolean = false,
): void => {
    const formatCurrency = (amount: number) =>
        formatAmount(amount, false);

    const rows =
        transfer.lines?.map((line) => [
            line.sku?.name || "Unknown Product",
            line.sku?.code || "N/A",
            line.quantity.toString(),
            formatCurrency(line.unitCost),
            formatCurrency(line.quantity * line.unitCost),
        ]) || [];

    const totalAmount =
        transfer.lines?.reduce((sum, line) => sum + line.quantity * line.unitCost, 0) || 0;

    generateFinAssistDocument({
        title: "STOCK TRANSFER",
        filename: `Transfer_${transfer.name || transfer.id}.pdf`,
        project,
        docNumber: transfer.name,
        docDate: new Date(transfer.createdAt || transfer.createdAt).toLocaleDateString(),
        metadataLeft: [
            { label: "From Location", value: transfer.fromLocation?.name || "N/A" },
            { label: "To Location", value: transfer.toLocation?.name || "N/A" },
        ],
        metadataRight: [{ label: "Reason", value: transfer.reason || "N/A" }],
        isDownload,
        includeSignature: true,
        table: {
            columns: ["Product", "SKU", "Qty", "Unit Cost", "Total Cost"],
            rows: rows,
            foot: [["", "", "", "Grand Total:", formatCurrency(totalAmount)]],
            columnStyles: {
                2: { halign: "center" },
                3: { halign: "right" },
                4: { halign: "right" },
            } as UserOptions["columnStyles"],
        },
    });
};
