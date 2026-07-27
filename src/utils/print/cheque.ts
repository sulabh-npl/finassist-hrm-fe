import type { ChequeRegisterEntry } from "@/types/account";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import { formatAmount } from "../currency";

export const printChequeDetails = (
    cheque: ChequeRegisterEntry,
    project?: Project,
    isDownload: boolean = false,
): void => {
    const formatCurrency = (amount: string) =>
        formatAmount(amount, false);

    const rows = [
        ["Amount", formatCurrency(cheque.amount + "")],
        ["Contact", cheque.contact?.name || "N/A"],
        ["Bank Account", cheque.bankAccount?.name || "N/A"],
        ["Account Number", cheque.accountNumber || "N/A"],
        ["Notes", cheque.description || "N/A"],
    ];

    generateFinAssistDocument({
        title: "CHEQUE DETAILS",
        filename: `Cheque_${cheque.name}.pdf`,
        project,
        docNumber: cheque.name,
        docDate: new Date(cheque.issueDate).toLocaleDateString(),
        metadataLeft: [
            { label: "Bank Name", value: cheque.bankName || "N/A" },
            { label: "Account Holder", value: cheque.accountHolderName || "N/A" },
        ],
        metadataRight: [
            { label: "Status", value: cheque.status, highlight: cheque.status === "CLEARED" },
            { label: "Type", value: cheque.type },
        ],
        isDownload,
        table: {
            columns: ["Field", "Detail"],
            rows: rows,
        },
    });
};
