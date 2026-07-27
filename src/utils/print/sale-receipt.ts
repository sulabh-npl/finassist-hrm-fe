import type { Project } from "@/types/project";
import type { DocumentEntry } from "@/types/document";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { formatDateTime } from "../date";
import { numberToWords } from "./template";
import { formatAmount } from "../currency";

// Standardize currency formatting (Adjust currency as needed)
const formatCurrency = (amount: number): string => {
    return formatAmount(amount, false);
};

export const printSaleReceipt = (
    order: DocumentEntry,
    project?: Project | null,
    isDownload: boolean = false,
): void => {
    // --- THE DRAWING LOGIC (Wrapped in a function) ---
    // We pass the document instance into this function so we can run it twice
    const drawContent = (doc: jsPDF): number => {
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 3;
        const printableWidth = pageWidth - margin * 2;
        let yPos = 6;

        const printCenter = (text: string, fontSize: number, isBold = false) => {
            doc.setFont("helvetica", isBold ? "bold" : "normal");
            doc.setFontSize(fontSize);
            const lines = doc.splitTextToSize(text || "", printableWidth);
            lines.forEach((line: string) => {
                const x = (pageWidth - doc.getTextWidth(line)) / 2;
                doc.text(line, x, yPos);
                yPos += fontSize * 0.4;
            });
            yPos += 1;
        };

        // padding at the top
        yPos += 4;

        // 1. Header
        printCenter(project?.name || "Company Name", 14, true);
        if (project?.description) printCenter(project.description, 9);
        if (project?.contact) printCenter(`Ph: ${project.contact}`, 9);
        if (project?.pan) printCenter(`PAN/VAT: ${project.pan}`, 9);

        yPos += 2;
        doc.setLineWidth(0.3);
        doc.setLineDashPattern([1, 1], 0);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 4;

        // 2. Bill To
        doc.setLineDashPattern([], 0);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);

        const customerName =
            order.contact?.name && order.contact.name !== "Walk-in Customer"
                ? order.contact.name
                : "Walk-in Customer";

        doc.text(`Customer: ${customerName}`, margin, yPos);
        yPos += 4;

        if (order.contact?.phone && customerName !== "Walk-in Customer") {
            doc.text(`Phone: ${order.contact.phone}`, margin, yPos);
            yPos += 4;
        }

        if (order.contact?.pan) {
            doc.text(`PAN: ${order.contact.pan}`, margin, yPos);
            yPos += 4;
        }

        doc.text(`Inv #: ${order.name}`, margin, yPos);
        yPos += 4;

        const dateStr = formatDateTime(order.createdAt);
        doc.text(`Date: ${dateStr}`, margin, yPos);
        yPos += 3;

        doc.setLineDashPattern([1, 1], 0);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 2;

        // 3. Table
        const tableHeaders = [["Item", "Qty", "Rate", "Total"]];
        const tableData =
            order.inventoryLineItems?.map((item) => [
                `${item.name}${item.description ? "\n" + item.description : ""}`,
                item.quantity.toString(),
                formatCurrency(item.rate).replace(/[^0-9.,]/g, ""),
                formatCurrency(item.quantity * item.rate).replace(/[^0-9.,]/g, ""),
            ]) || [];

        autoTable(doc, {
            startY: yPos,
            head: tableHeaders,
            body: tableData,
            theme: "plain",
            styles: {
                font: "helvetica",
                fontSize: 8,
                cellPadding: 1,
                textColor: [0, 0, 0],
                overflow: "linebreak",
            },
            headStyles: {
                fontStyle: "bold",
                cellPadding: { top: 1, bottom: 2, left: 1, right: 1 },
            },
            columnStyles: {
                0: { cellWidth: 32 },
                1: { cellWidth: 10, halign: "center" },
                2: { cellWidth: 14, halign: "right" },
                3: { cellWidth: 18, halign: "right", fontStyle: "bold" },
            },
            margin: { left: margin, right: margin },
            tableWidth: printableWidth,
        });

        // jspdf-autotable attaches lastAutoTable at runtime; typings don't include it.
        const lastAutoTable = (doc as unknown as { lastAutoTable?: { finalY: number } })
            .lastAutoTable;
        yPos = (lastAutoTable?.finalY ?? yPos) + 3;

        doc.setLineDashPattern([1, 1], 0);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 4;

        // 4. Totals
        const valueX = pageWidth - margin;
        const labelX = pageWidth - margin - 35;

        const addTotalRow = (label: string, value: number, isBold = false) => {
            doc.setFont("helvetica", isBold ? "bold" : "normal");
            doc.text(label, labelX, yPos);
            doc.text(formatCurrency(value), valueX, yPos, { align: "right" });
            yPos += isBold ? 5 : 4.5;
        };

        yPos += 2;
        doc.setFontSize(8);

        addTotalRow("Subtotal:", order.subTotal);
        if (order.totalDiscount > 0) addTotalRow("Discount:", -order.totalDiscount);
        if (order.totalCharges > 0) addTotalRow("Extra Charges:", order.totalCharges);
        if (order.totalTax > 0) addTotalRow("Tax:", order.totalTax);

        yPos += 2;
        doc.setLineDashPattern([], 0);
        doc.setLineWidth(0.3);
        doc.line(labelX, yPos - 3, valueX, yPos - 3);

        yPos += 2;
        doc.setFontSize(9);
        addTotalRow("TOTAL:", order.grandTotal, true);

        doc.setFontSize(8);
        const paidAmount = order.totalPaid || 0;
        const dueAmount = order.grandTotal - paidAmount;

        addTotalRow("Paid:", paidAmount);
        if (dueAmount > 0) addTotalRow("Balance Due:", dueAmount, true);

        yPos += 2;
        doc.setLineDashPattern([1, 1], 0);
        doc.setLineWidth(0.3);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 4;

        // 5. Amount in Words
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        const words = `Amount in words: ${numberToWords(order.grandTotal)}`;
        const splitWords = doc.splitTextToSize(words, printableWidth);

        splitWords.forEach((line: string) => {
            doc.text(line, margin, yPos);
            yPos += 3.5;
        });

        yPos += 4;
        printCenter("Thank you for your business!", 9, true);

        // Add a 5mm buffer at the very end for the printer's cutting blade
        yPos += 10;

        return yPos; // Return the final calculated height!
    };

    // --- TWO-PASS EXECUTION ---

    // Pass 1: The Dummy Render
    // Create a massive document just to calculate how tall the content is
    const dummyDoc = new jsPDF("p", "mm", [80, 1000]);
    const finalCalculatedHeight = drawContent(dummyDoc);

    // Pass 2: The Real Render
    // Create the actual document with the perfectly calculated height
    const finalDoc = new jsPDF("p", "mm", [80, finalCalculatedHeight]);
    drawContent(finalDoc); // Draw it for real

    // --- 6. OUTPUT ---
    if (isDownload) {
        finalDoc.save(`receipt-${order.name || "order"}.pdf`);
    } else {
        finalDoc.autoPrint();
        window.open(finalDoc.output("bloburl"), "_blank");
    }
};

// (Using shared numberToWords from template.ts)
