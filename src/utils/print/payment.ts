import type { DocumentPayment } from "@/types/document";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import { formatAmount } from "../currency";

export const printPaymentReceipt = (
    payment: DocumentPayment,
    project?: Project,
    isDownload: boolean = false,
): void => {
    const formatCurrency = (amount: number) =>
        formatAmount(amount, false);

    const rows = [
        ["Payment Amount", formatCurrency(payment.totalAmount)],
        ["Account", payment.cashAccount?.name || "N/A"],
        ["Notes", payment.description || "N/A"],
    ];

    generateFinAssistDocument({
        title: "PAYMENT RECEIPT",
        filename: `Payment_${payment.name || payment.id.slice(0, 8)}.pdf`,
        project,
        docNumber: payment.name || payment.id.slice(0, 8),
        docDate: new Date(payment.paymentDate || payment.createdAt).toLocaleDateString(),
        metadataLeft: [{ label: "Contact", value: payment.contact?.name || "N/A" }],
        metadataRight: [
        ],
        isDownload,
        includeSignature: true,
        table: {
            columns: ["Description", "Detail"],
            rows: rows,
        },
    });
};
