import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { UserOptions } from "jspdf-autotable";
import type { Project } from "@/types/project";

// ─── Public Types ─────────────────────────────────────────────────────────────

export interface DocMetadata {
    label: string;
    value: string;
    highlight?: boolean;
}

export interface TableConfiguration {
    columns: string[];
    rows: (string | number)[][];
    /** NOT used for the main quotation footer — those are rendered separately.
     *  Still usable for additional sections (e.g. payment history). */
    foot?: (string | number)[][];
    columnStyles?: UserOptions["columnStyles"];
}

export interface FinAssistDocumentSection {
    title: string;
    table: TableConfiguration;
}

/** Summary row shown below the main table (right-aligned block). */
export interface SummaryRow {
    label: string;
    value: string;
    bold?: boolean;
}

export interface FinAssistDocumentConfig {
    title: string;
    filename: string;
    project?: Project;
    /** Left "To" block — who the document is addressed to */
    metadataLeft: DocMetadata[];
    /** Right meta block — Quotation No, Miti (date), etc. */
    metadataRight: DocMetadata[];
    table: TableConfiguration;
    /** Total quantity displayed in last body row of table */
    totalQuantity?: string;
    /** Rows shown right-aligned below the table (Subtotal / Taxable / Vat / Grand Total) */
    summaryRows?: SummaryRow[];
    additionalSections?: FinAssistDocumentSection[];
    includeSignature?: boolean;
    isDownload?: boolean;
    /** Name printed above the PREPARED BY signature line */
    preparedBy?: string;
    /** Terms & conditions / notes printed bottom-left */
    termsAndConditions?: string;
    /** Amount in words — auto-computed from summaryRows if omitted */
    amountInWords?: string;
    // Legacy (no longer used in template, kept for backward compat)
    docNumber?: string;
    docDate?: string;
}

// ─── Colours ─────────────────────────────────────────────────────────────────

type RGB = [number, number, number];

const C = {
    black: [0, 0, 0] as RGB,
    navy: [15, 44, 117] as RGB,
    darkText: [40, 40, 40] as RGB,
    gray: [100, 100, 100] as RGB,
    lineGray: [180, 180, 180] as RGB,
    headFill: [44, 62, 80] as RGB,
    white: [255, 255, 255] as RGB,
    rowAlt: [252, 252, 252] as RGB,
    grandBg: [232, 240, 254] as RGB,   // light blue for Grand Total row
};

// ─── Number → Words ───────────────────────────────────────────────────────────

function toWords(num: number): string {
    if (num === 0) return "Zero";

    const ones = [
        "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
        "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
    ];
    const tens = [
        "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    ];

    function convertBelowThousand(n: number): string {
        if (n === 0) return "";
        if (n < 20) return ones[n];
        if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
        return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + convertBelowThousand(n % 100) : "");
    }

    let out = "";
    let temp = num;

    if (temp >= 10000000) {
        const crores = Math.floor(temp / 10000000);
        out += convertBelowThousand(crores) + " Crore ";
        temp %= 10000000;
    }
    if (temp >= 100000) {
        const lakhs = Math.floor(temp / 100000);
        out += convertBelowThousand(lakhs) + " Lakh ";
        temp %= 100000;
    }
    if (temp >= 1000) {
        const thousands = Math.floor(temp / 1000);
        out += convertBelowThousand(thousands) + " Thousand ";
        temp %= 1000;
    }
    if (temp > 0) {
        out += convertBelowThousand(temp);
    }

    return out.trim();
}

export function numberToWords(amount: number): string {
    if (amount === 0) return "Zero rupees only.";

    const isNegative = amount < 0;
    const absAmt = Math.abs(amount);

    const fixedAmount = absAmt.toFixed(2);
    const parts = fixedAmount.split(".");
    const rupees = parseInt(parts[0], 10);
    const paisa = parseInt(parts[1], 10);

    const rupeeStr = rupees > 0 ? toWords(rupees) : "";
    const paisaStr = paisa > 0 ? toWords(paisa) : "";

    let result = isNegative ? "Minus " : "";

    if (rupeeStr && paisaStr) {
        result += `${rupeeStr} rupees and ${paisaStr.toLowerCase()} paisa`;
    } else if (rupeeStr) {
        result += `${rupeeStr} rupees`;
    } else if (paisaStr) {
        result += `${paisaStr} paisa`;
    } else {
        result += "Zero rupees";
    }

    return result.trim() + " only.";
}

// ─── Main Export ─────────────────────────────────────────────────────────────

export const generateFinAssistDocument = (config: FinAssistDocumentConfig): void => {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pw = doc.internal.pageSize.getWidth();   // 210 mm
    const ph = doc.internal.pageSize.getHeight();  // 297 mm
    const ML = 14;   // left margin
    const MR = 14;   // right margin
    const RX = pw - MR; // right edge

    // ── HELPERS ──────────────────────────────────────────────────────────────

    const setFont = (style: "normal" | "bold", size: number, color: RGB) => {
        doc.setFont("helvetica", style);
        doc.setFontSize(size);
        doc.setTextColor(...color);
    };

    // ── 1. COMPANY HEADER ────────────────────────────────────────────────────
    let hY = 14;

    const proj = config.project;
    if (proj) {
        setFont("bold", 20, C.navy);
        doc.text(proj.name.toUpperCase(), ML, hY);
        hY += 7;

        setFont("normal", 9, C.darkText);
        if (proj.pan) { doc.text(`PAN: ${proj.pan}`, ML, hY); hY += 4.5; }
        if (proj.description) { doc.text(proj.description, ML, hY); hY += 4.5; }
        if (proj.contact) { doc.text(`Phone: ${proj.contact}`, ML, hY); hY += 4.5; }
    } else {
        setFont("bold", 20, C.navy);
        doc.text("FIN-ASSIST", ML, hY);
        hY += 9;
    }

    // ── 2. TO BLOCK (left, vertical accent line) + DOC META (right) ─────────────────
    const boxY = hY + 5;
    const boxW = (pw - ML - MR) * 0.55;   // ~55 % of usable width

    // "To," text (navy, bold)
    setFont("bold", 10, C.navy);
    doc.text("To,", ML + 4, boxY + 4);

    // Customer name (bold) then other details
    let toY = boxY + 9.5;
    config.metadataLeft.forEach((item) => {
        if (item.label === "Customer" || item.label === "Vendor") {
            setFont("bold", 10.5, C.black);
            doc.text(item.value.toUpperCase(), ML + 4, toY);
            toY += 5.5;
        } else {
            setFont("normal", 9.5, C.darkText);
            const lines = doc.splitTextToSize(item.value, boxW - 6);
            doc.text(lines, ML + 4, toY);
            toY += lines.length * 4.8;
        }
    });

    // Draw left vertical accent line matching the exact text height
    doc.setDrawColor(...C.navy);
    doc.setLineWidth(0.8);
    doc.line(ML, boxY + 1, ML, toY - 1);

    // Right meta (Quotation No, Miti…)
    // Label column starts at ~58 % of usable width
    const metaLabelX = ML + boxW + 10;
    let metaY = boxY + 4;

    config.metadataRight.forEach((item) => {
        setFont("bold", 9, C.black);
        doc.text(`${item.label}:`, metaLabelX, metaY);

        setFont("normal", 9, item.highlight ? C.navy : C.darkText);
        doc.text(item.value, RX, metaY, { align: "right" });
        metaY += 5.5;
    });

    // ── 3. DOCUMENT TITLE (centered) ─────────────────────────────────────────
    const titleY = Math.max(toY, metaY) + 8;
    setFont("bold", 14, C.navy);
    doc.text(config.title.toUpperCase(), pw / 2, titleY, { align: "center" });

    // ── 4. MAIN ITEM TABLE ───────────────────────────────────────────────────
    const tableStartY = titleY + 5;

    // Build body: add "Total Quantity" row at the bottom if provided
    const bodyRows: (string | number)[][] = [...config.table.rows];
    const qtyColIndex = config.table.columns.findIndex(c => c.toLowerCase() === "qty" || c.toLowerCase() === "quantity");
    const targetQtyIdx = qtyColIndex !== -1 ? qtyColIndex : 3;

    if (config.totalQuantity !== undefined) {
        const colCount = config.table.columns.length;
        const totalQtyRow = Array(colCount).fill("");
        totalQtyRow[targetQtyIdx] = config.totalQuantity;
        if (targetQtyIdx > 0) {
            totalQtyRow[targetQtyIdx - 1] = "Total Quantity";
        }
        bodyRows.push(totalQtyRow);
    }

    autoTable(doc, {
        startY: tableStartY,
        head: [config.table.columns],
        body: bodyRows,
        foot: config.table.foot,
        theme: "grid",
        margin: { left: ML, right: MR },
        headStyles: {
            fillColor: C.navy,
            textColor: C.white,
            fontStyle: "bold",
            fontSize: 9,
            cellPadding: { top: 3, bottom: 3, left: 3, right: 3 },
        },
        bodyStyles: {
            textColor: C.darkText,
            fontSize: 8.5,
            cellPadding: { top: 2.5, bottom: 2.5, left: 3, right: 3 },
            lineColor: C.lineGray,
            lineWidth: 0.2,
        },
        footStyles: {
            fillColor: C.white,
            textColor: C.black,
            fontStyle: "bold",
            fontSize: 9,
            lineColor: C.lineGray,
            lineWidth: 0.2,
        },
        columnStyles: config.table.columnStyles,
        alternateRowStyles: { fillColor: C.rowAlt },
        didParseCell: (data) => {
            if (data.section !== "body") return;
            // "Total Quantity" row = last body row if totalQuantity was added
            if (config.totalQuantity !== undefined &&
                data.row.index === bodyRows.length - 1) {
                data.cell.styles.fontStyle = "bold";
                data.cell.styles.fillColor = C.white;
                data.cell.styles.textColor = C.black;
            }
            // Align "Total Quantity" label cell right
            if (config.totalQuantity !== undefined &&
                data.row.index === bodyRows.length - 1 &&
                data.column.index === targetQtyIdx - 1) {
                data.cell.styles.halign = "right";
            }
        },
        styles: { overflow: "linebreak", lineColor: C.lineGray, lineWidth: 0.2 },
    });

    const tableEndY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? tableStartY);

    // ── 5. SUMMARY ROWS + AMOUNT IN WORDS (below table) ─────────────────────
    const belowY = tableEndY + 6;

    // Summary rows (Subtotal / Taxable / Vat / Grand Total) — right side
    const summaryRows = config.summaryRows ?? [];
    const summaryRightX = RX;
    const summaryLabelX = summaryRightX - 55;  // label starts ~55 mm from right

    let sumY = belowY;
    summaryRows.forEach((row, idx) => {
        const isLast = idx === summaryRows.length - 1;

        if (isLast) {
            // Grand Total: draw a filled rect behind the text
            doc.setFillColor(...C.white);
            doc.rect(summaryLabelX - 2, sumY - 4, summaryRightX - summaryLabelX + 2, 7, "F");
        }

        setFont(row.bold ? "bold" : "normal", 9, row.bold ? C.black : C.darkText);
        doc.text(row.label, summaryLabelX, sumY);
        doc.text(row.value, summaryRightX, sumY, { align: "right" });

        if (isLast) {
            // Underline for Grand Total
            doc.setDrawColor(...C.lineGray);
            doc.setLineWidth(0.3);
            doc.line(summaryLabelX - 2, sumY - 4.5, summaryRightX, sumY - 4.5);
        }

        sumY += 6;
    });

    // Amount in words (left side, aligned to same vertical range as summaryRows)
    const wordsWidth = summaryLabelX - ML - 6;

    // Compute grand total for words from last summaryRow value
    let wordsY = belowY;
    let amtWords = config.amountInWords ?? "";
    if (!amtWords && summaryRows.length > 0) {
        const grandTotalRow = summaryRows.find(
            (row) =>
                row.label.toLowerCase() === "grand total" ||
                row.label.toLowerCase() === "total"
        ) || summaryRows[summaryRows.length - 1];

        const val = grandTotalRow.value;
        const parsed = parseFloat(val.replace(/[^0-9.-]/g, ""));
        if (!isNaN(parsed)) amtWords = numberToWords(parsed);
    }

    if (amtWords) {
        const startWordsY = wordsY;
        setFont("bold", 9, C.navy);
        doc.text("Amount In Words", ML + 4, wordsY + 4);
        wordsY += 9;

        setFont("normal", 8.5, C.darkText);
        const wLines = doc.splitTextToSize(amtWords, wordsWidth - 6);
        doc.text(wLines, ML + 4, wordsY);
        wordsY += wLines.length * 4.5;

        // Draw left vertical accent line
        doc.setDrawColor(...C.navy);
        doc.setLineWidth(0.8);
        doc.line(ML, startWordsY + 1, ML, wordsY - 1);

        wordsY += 6;
    }

    // Terms & Conditions (left side, below amount in words)
    if (config.termsAndConditions) {
        setFont("bold", 8.5, C.navy);
        doc.text("Terms & Conditions", ML, wordsY);
        wordsY += 5;

        setFont("normal", 8, C.darkText);
        const tcLines = doc.splitTextToSize(config.termsAndConditions, wordsWidth);
        doc.text(tcLines, ML, wordsY);
    }

    // ── 6. ADDITIONAL SECTIONS (e.g. Payment History) ────────────────────────
    let currentY = Math.max(sumY, wordsY) + 6;
    if (config.additionalSections) {
        for (const section of config.additionalSections) {
            if (currentY > ph - 50) { doc.addPage(); currentY = 20; }
            setFont("bold", 11, C.black);
            doc.text(section.title, ML, currentY);
            currentY += 4;

            autoTable(doc, {
                startY: currentY,
                head: [section.table.columns],
                body: section.table.rows,
                foot: section.table.foot,
                theme: "grid",
                margin: { left: ML, right: MR },
                headStyles: { fillColor: C.headFill, textColor: C.white, fontStyle: "bold", fontSize: 9 },
                bodyStyles: { textColor: C.darkText, fontSize: 8.5 },
                footStyles: { fillColor: C.white, textColor: C.black, fontStyle: "bold", fontSize: 9 },
                columnStyles: section.table.columnStyles,
                styles: { overflow: "linebreak", lineColor: C.lineGray, lineWidth: 0.2 },
            });
            currentY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY) + 8;
        }
    }

    // ── 7. SIGNATURE BLOCK ────────────────────────────────────────────────────
    if (config.includeSignature) {
        const totalPages = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
        doc.setPage(totalPages);

        const sigBaseY = ph - 32;
        const lineLen = 52;
        const sig1X = ML;
        const sig2X = pw / 2 - lineLen / 2;
        const sig3X = RX - lineLen;

        doc.setDrawColor(...C.darkText);
        doc.setLineWidth(0.5);
        [sig1X, sig2X, sig3X].forEach(x => doc.line(x, sigBaseY, x + lineLen, sigBaseY));

        // Prepared by name above left line
        if (config.preparedBy) {
            setFont("normal", 8.5, C.darkText);
            doc.text(config.preparedBy, sig1X + lineLen / 2, sigBaseY - 3, { align: "center" });
        }

        setFont("bold", 8, C.darkText);
        doc.text("PREPARED BY:", sig1X + lineLen / 2, sigBaseY + 5, { align: "center" });
        doc.text("RECEIVED BY:", sig2X + lineLen / 2, sigBaseY + 5, { align: "center" });
        doc.text(`REGARDS: ${(proj?.name ?? "FIN-ASSIST").toUpperCase()}`, sig3X + lineLen / 2, sigBaseY + 5, { align: "center" });
    }

    // ── 8. PAGE FOOTER ────────────────────────────────────────────────────────
    const totalPages = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
    const printDate = new Date().toLocaleString("en-US", {
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit",
        hour12: false,
    });

    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setDrawColor(...C.lineGray);
        doc.setLineWidth(0.3);
        doc.line(ML, ph - 13, RX, ph - 13);

        setFont("normal", 7.5, C.gray);
        doc.text(`Page: ${i} of ${totalPages}`, pw / 2, ph - 8, { align: "center" });
        doc.text(`Printed on: ${printDate}`, RX, ph - 8, { align: "right" });
    }

    // ── 9. OUTPUT ─────────────────────────────────────────────────────────────
    if (config.isDownload) {
        doc.save(config.filename);
    } else {
        doc.autoPrint();
        window.open(doc.output("bloburl"), "_blank");
    }
};
