import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import type { UserOptions } from "jspdf-autotable";
import type { DocumentEntry } from "@/types/document";
import { formatAmount } from "../currency";
import { formatDate } from "../date";

export const printQuotationDetails = (
    quotation: DocumentEntry,
    project?: Project | null,
    isDownload: boolean = false,
): void => {
    if (!quotation) return;

    const fmt = (amount: number) =>
        formatAmount(amount, false);

    // Build "To" block from contact details
    const metadataLeft = [
        { label: "Customer", value: quotation.contact?.name || "Customer" },
        ...(quotation.contact?.pan ? [{ label: "PAN", value: quotation.contact.pan }] : []),
        ...(quotation.contact?.address
            ? [{ label: "Address", value: quotation.contact.address }]
            : []),
    ];

    // Doc reference / date block (right side)
    const metadataRight = [
        {
            label: "Quotation No",
            value: quotation.name,
        },
        { label: "Miti", value: formatDate(quotation.createdAt) },
        ...(quotation.dueDate
            ? [
                {
                    label: "Valid Until",
                    value: formatDate(quotation.dueDate),
                },
            ]
            : []),
    ];

    // Table rows: S.N. | HS Code | Item Name | Qty | Rate | Disc. | Amount
    let sn = 1;
    const rows: (string | number)[][] =
        quotation.inventoryLineItems?.map((line) => [
            sn++,
            "", // HS Code — not stored, leave blank
            line.description ? `${line.name}\n${line.description}` : line.name,
            `${line.quantity.toFixed(2)} Pcs`,
            fmt(line.rate),
            line.discount > 0 ? fmt(line.discount) : "",
            fmt(line.totalAmount),
        ]) || [];

    // Total quantity
    const totalQty = (quotation.inventoryLineItems || []).reduce((acc, l) => acc + l.quantity, 0);

    // Summary rows
    const summaryRows = [
        { label: "Subtotal", value: fmt(quotation.subTotal + quotation.totalDiscount) },
        { label: "Taxable Amount", value: fmt(quotation.subTotal) },
        { label: "VAT (13%)", value: fmt(quotation.totalTax) },
        ...(quotation.totalCharges > 0
            ? [{ label: "Extra Charges", value: fmt(quotation.totalCharges) }]
            : []),
        { label: "Grand Total", value: fmt(quotation.grandTotal), bold: true },
    ];

    generateFinAssistDocument({
        title: "Sales Quotation",
        filename: `QUOTATION_${quotation.name || quotation.id.slice(0, 8)}.pdf`,
        project: project as any,
        metadataLeft,
        metadataRight,
        isDownload,
        includeSignature: true,
        totalQuantity: `${totalQty.toFixed(2)} Pcs`,
        summaryRows,
        termsAndConditions: [quotation.description, quotation.terms].filter(Boolean).join("\n\n") || undefined,
        table: {
            columns: ["S.N.", "HS Code", "Item Name", "Qty", "Rate", "Disc.", "Amount"],
            rows,
            columnStyles: {
                0: { cellWidth: 10, halign: "center" },
                1: { cellWidth: 18, halign: "center" },
                2: { cellWidth: "auto" },
                3: { cellWidth: 22, halign: "right" },
                4: { cellWidth: 28, halign: "right" },
                5: { cellWidth: 18, halign: "right" },
                6: { cellWidth: 30, halign: "right" },
            } as UserOptions["columnStyles"],
        },
    });
};
