import type { DocumentEntry } from "@/types/document";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";
import type { UserOptions } from "jspdf-autotable";
import { formatDate } from "../date";
import { formatAmount } from "../currency";

export const printOrderDetails = (
    order: DocumentEntry,
    project?: Project,
    isDownload: boolean = false,
): void => {
    const fmt = (amount: number) =>
        formatAmount(amount, false)

    const isSale = order.documentType === "SALE";
    const docTitle = isSale ? "Sales Invoice" : "Purchase Entry";
    const contactLabel = isSale ? "Customer" : "Vendor";

    // ── "To" block ──────────────────────────────────────────────────────────
    const metadataLeft = [
        { label: contactLabel, value: order.contact?.name || "Walk-in Customer" },
        ...(order.location ? [{ label: "Location", value: order.location.name }] : []),
    ];

    // ── Doc reference block (right) ─────────────────────────────────────────
    const metadataRight = [
        { label: isSale ? "Invoice No" : "Entry No", value: order.name || order.id.slice(0, 8) },
        { label: "Date", value: formatDate(order.createdAt) },
        {
            label: "Status",
            value: order.status,
            highlight: order.status === "POSTED",
        },
        {
            label: "Payment",
            value: order.totalPaid >= order.grandTotal ? "PAID" : "UNPAID",
            highlight: order.totalPaid >= order.grandTotal,
        },
    ];

    // ── Table rows: S.N. | HS Code | Item Name | Qty | Rate | Disc. | Amount ─
    let sn = 1;
    const rows: (string | number)[][] =
        order.inventoryLineItems?.map((line) => {
            let name = line.name;
            if (line.description) {
                name += `\n${line.description}`;
            }
            if (line.serialNumber) {
                name += `\nSerial No: ${line.serialNumber}`;
            }
            if (line.batchNumber) {
                name += `\nBatch No: ${line.batchNumber}`;
            }
            if (line.expirationDate) {
                name += `\nExp: ${formatDate(line.expirationDate)}`;
            }
            return [
                sn++,
                "", // HS Code – not stored
                name,
                `${line.quantity.toFixed(2)} Pcs`,
                fmt(line.rate),
                line.discount > 0 ? fmt(line.discount) : "",
                fmt(line.totalAmount),
            ];
        }) || [];

    const totalQty = (order.inventoryLineItems || []).reduce((acc, l) => acc + l.quantity, 0);

    // Summary rows
    const summaryRows = [
        { label: "Subtotal", value: fmt(order.subTotal + order.totalDiscount) },
        { label: "Taxable Amount", value: fmt(order.subTotal) },
        { label: "VAT (13%)", value: fmt(order.totalTax) },
        ...(order.totalDiscount > 0
            ? [{ label: "Discount", value: fmt(order.totalDiscount) }]
            : []),
        { label: "Grand Total", value: fmt(order.grandTotal), bold: true },
        { label: "Paid", value: fmt(order.totalPaid) },
        { label: "Balance", value: fmt(order.grandTotal - order.totalPaid) },
    ];

    // ── Payment history section (additional table) ───────────────────────────
    const paymentRows =
        order.paymentAllocations
            ?.filter((p) => p.amount > 0 && p.payment?.status === "POSTED")
            .map((allocation) => [
                formatDate(allocation.payment?.paymentDate || allocation.createdAt),
                allocation.payment?.cashAccount?.name || "N/A",
                fmt(allocation.amount),
            ]) || [];

    generateFinAssistDocument({
        title: docTitle,
        filename: `${order.documentType}_${order.name || order.id.slice(0, 8)}.pdf`,
        project,
        metadataLeft,
        metadataRight,
        isDownload,
        includeSignature: true,
        preparedBy: order.createdBy?.name,
        totalQuantity: `${totalQty.toFixed(2)} Pcs`,
        summaryRows,
        termsAndConditions: [order.description, order.terms].filter(Boolean).join("\n\n") || undefined,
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
        additionalSections:
            paymentRows.length > 0
                ? [
                    {
                        title: "Payment History",
                        table: {
                            columns: ["Date", "Account", "Amount"],
                            rows: paymentRows,
                            columnStyles: {
                                2: { halign: "right" },
                            } as UserOptions["columnStyles"],
                        },
                    },
                ]
                : [],
    });
};
