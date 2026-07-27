import type { JournalEntry } from "@/types/account";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import { formatAmount } from "../currency";
import type { UserOptions } from "jspdf-autotable";

export const printJournalEntry = (
    entry: JournalEntry,
    project?: Project,
    isDownload: boolean = false,
): void => {
    const formatCurrency = (amount: number) =>
        formatAmount(amount, false);

    let totalDebit = 0;
    let totalCredit = 0;
    const rows: (string | number)[][] = [];

    entry.lines?.forEach((line) => {
        const d = line.debit;
        const c = line.credit;
        totalDebit += d;
        totalCredit += c;
        rows.push([
            line.account?.code?.toString() || "-",
            line.account?.name || "-",
            line.description || "-",
            d > 0 ? formatCurrency(d) : "",
            c > 0 ? formatCurrency(c) : "",
        ]);
    });

    const config = {
        title: "Journal Entry",
        filename: `JE_${entry.name || entry.id.slice(0, 8)}.pdf`,
        project,
        docNumber: entry.name || entry.id.slice(0, 8),
        docDate: new Date(entry.createdAt).toLocaleDateString(),
        isDownload,
        includeSignature: true,
        metadataLeft: [{ label: "Reference", value: entry.name || "N/A" }],
        metadataRight: [
            { label: "Type", value: entry.type },
            { label: "Status", value: entry.status, highlight: entry.status === "POSTED" },
        ],
        table: {
            columns: ["Code", "Account Name", "Description", "Debit", "Credit"],
            rows: rows,
            foot: [["", "", "Total:", formatCurrency(totalDebit), formatCurrency(totalCredit)]],
            columnStyles: {
                0: { cellWidth: 20 },
                3: { halign: "right", cellWidth: 35 },
                4: { halign: "right", cellWidth: 35 },
            } as UserOptions["columnStyles"],
        },
    };

    // Execute the shared engine
    generateFinAssistDocument(config);
};
