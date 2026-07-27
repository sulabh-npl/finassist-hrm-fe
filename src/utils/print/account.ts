import type { Account } from "@/types/account";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import { formatAmount } from "../currency";

export const printAccountDetails = (
    account: Account,
    project?: Project,
    isDownload: boolean = false,
): void => {
    const formatCurrency = (amount: string | number | null) => {
        const val = typeof amount === "string" ? parseFloat(amount) : amount;
        return formatAmount(val || 0, false);
    };


    const rows = [
        ["Total Debits", formatCurrency(account.totalDebits)],
        ["Total Credits", formatCurrency(account.totalCredits)],
        ["Net Balance", formatCurrency(account.totalDebits - account.totalCredits)],
    ];

    generateFinAssistDocument({
        title: "ACCOUNT DETAILS",
        filename: `Account_${account.code || account.id}.pdf`,
        project,
        docNumber: account.code?.toString() || account.id.slice(0, 8),
        docDate: new Date().toLocaleDateString(),
        metadataLeft: [
            { label: "Account Name", value: account.name },
            { label: "Sub-Type", value: account.subType },
        ],
        metadataRight: [
            { label: "Account Type", value: account.type },
            { label: "Cash Type", value: account.cashAccountType || "GENERAL" },
        ],
        isDownload,
        table: {
            columns: ["Metric", "Balance"],
            rows: rows,
        },
    });
};
