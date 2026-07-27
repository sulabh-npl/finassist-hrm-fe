import type { Contact } from "@/types/contact";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import { formatAmount } from "../currency";

export const printContactDetails = (
    contact: Contact,
    project?: Project,
    isDownload: boolean = false,
    balances?: { arNet: number; apNet: number },
): void => {
    const formatCurrency = (amount: number) =>
        formatAmount(Math.abs(amount), false);

    const metadataLeft = [
        { label: "Name", value: `${contact.name}` },
        { label: "PAN", value: contact.pan || "N/A" },
        { label: "Email", value: contact.email || "N/A" },
        { label: "Phone", value: contact.phone || "N/A" },
    ];

    const metadataRight = [
        {
            label: "Type",
            value: contact.isCustomer ? "Customer" : contact.isSupplier ? "Supplier" : "General",
        },
        {
            label: "Status",
            value: contact.isActive ? "ACTIVE" : "INACTIVE",
            highlight: contact.isActive,
        },
    ];

    const rows = [
        ["Address", contact.address || "N/A"],
        ["Bio", contact.bio || "N/A"],
    ];

    if (balances) {
        const overallNet = balances.arNet - balances.apNet;
        const overallLabel =
            overallNet > 0 ? "They owe us" : overallNet < 0 ? "We owe them" : "Settled";

        rows.push(["AR Balance (Receivable)", formatCurrency(balances.arNet)]);
        rows.push(["AP Balance (Payable)", formatCurrency(balances.apNet)]);
        rows.push(["Net Position", `${overallLabel}: ${formatCurrency(overallNet)}`]);
    }

    generateFinAssistDocument({
        title: "Contact Details",
        filename: `Contact_${contact.name}_${contact.id.slice(0, 8)}.pdf`,
        project,
        docNumber: contact.id.slice(0, 8),
        docDate: new Date().toLocaleDateString(),
        metadataLeft,
        metadataRight,
        isDownload,
        table: {
            columns: ["Field", "Detail"],
            rows: rows,
        },
    });
};
