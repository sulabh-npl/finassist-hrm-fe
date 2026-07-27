import type { DocumentEntry } from "@/types/document";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import { formatAmount } from "../currency";
import type { UserOptions } from "jspdf-autotable";

export const printCreditNote = (
    note: DocumentEntry,
    project?: Project,
    isDownload: boolean = false,
): void => {
    const formatCurrency = (amount: number) =>
        formatAmount(amount, false);

    const isCreditNote = note.documentType === "CREDIT_NOTE";
    const title = isCreditNote ? "CREDIT NOTE" : "DEBIT NOTE";

    const rows =
        note.inventoryLineItems?.map((line) => [
            line.name,
            line.quantity.toString(),
            formatCurrency(line.rate),
            formatCurrency(line.taxAmount),
            formatCurrency(line.totalAmount),
        ]) || [];

    const foot = [
        ["", "", "", "Subtotal:", formatCurrency(note.subTotal)],
        ["", "", "", "Tax:", formatCurrency(note.totalTax)],
        ["", "", "", "Total:", formatCurrency(note.grandTotal)],
        ["", "", "", "Refunded:", formatCurrency(note.totalPaid)],
    ];

    generateFinAssistDocument({
        title,
        filename: `${title.replace(" ", "_")}_${note.name || note.id.slice(0, 8)}.pdf`,
        project,
        docNumber: note.name || note.id.slice(0, 8),
        docDate: new Date(note.createdAt).toLocaleDateString(),
        metadataLeft: [
            { label: "Contact", value: note.contact?.name || "N/A" },
            { label: "Location", value: note.location?.name || "N/A" },
        ],
        metadataRight: [
            { label: "Status", value: note.status, highlight: note.status === "POSTED" },
            { label: "Reason", value: note.description || "N/A" },
        ],
        isDownload,
        includeSignature: true,
        table: {
            columns: ["Item", "Qty", "Rate", "Tax", "Total"],
            rows,
            foot,
            columnStyles: {
                1: { halign: "center" },
                2: { halign: "right" },
                3: { halign: "right" },
                4: { halign: "right" },
            } as UserOptions["columnStyles"],
        },
    });
};
