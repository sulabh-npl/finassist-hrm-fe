import type { StockAdjustment } from "@/types/inventory";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import { formatAmount } from "../currency";
import type { UserOptions } from "jspdf-autotable";

export const printStockAdjustment = (
    adjustment: StockAdjustment,
    project?: Project,
    isDownload: boolean = false,
): void => {
    const formatCurrency = (amount: number) =>
        formatAmount(amount, false);

    const rows =
        adjustment.lines?.map((line) => [
            line.sku?.name || "Unknown Product",
            line.sku?.code || "N/A",
            line.adjustmentType || line.adjustmentType || "N/A",
            line.quantity.toString(),
            formatCurrency(line.rate || 0),
            formatCurrency(line.quantity * line.rate || 0),
        ]) || [];

    const totalValue =
        adjustment.lines?.reduce(
            (sum, line) => sum + line.quantity * line.rate || 0,
            0,
        ) || 0;

    generateFinAssistDocument({
        title: "STOCK ADJUSTMENT",
        filename: `Adjustment_${adjustment.name || adjustment.id}.pdf`,
        project,
        docNumber: adjustment.name,
        docDate: new Date(adjustment.createdAt).toLocaleDateString(),
        metadataLeft: [
            { label: "Location", value: adjustment.location?.name || "N/A" },
            { label: "Reason", value: adjustment.reason || "N/A" },
        ],
        metadataRight: [
            {
                label: "Posted At",
                value: adjustment.postedAt
                    ? new Date(adjustment.postedAt).toLocaleDateString()
                    : "DRAFT",
            },
        ],
        isDownload,
        includeSignature: true,
        table: {
            columns: ["Product", "SKU", "Type", "Qty", "Cost", "Total Value"],
            rows: rows,
            foot: [["", "", "", "", "Total Value:", formatCurrency(totalValue)]],
            columnStyles: {
                3: { halign: "center" },
                4: { halign: "right" },
                5: { halign: "right" },
            } as UserOptions["columnStyles"],
        },
    });
};
