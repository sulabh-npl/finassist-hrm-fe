import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AlertCircle, Calendar, Printer, Download, FileText, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatAmount } from "@/utils/currency";
import { formatDateTime, formatDate } from "@/utils/date";
import { apiClient } from "@/utils/api";
import { generateFinAssistDocument } from "@/utils/print/template";
import type { UserOptions } from "jspdf-autotable";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

// Local types matching the Quotation types
type QuotationStatus = "DRAFT" | "POSTED" | "APPROVED" | "CANCELLED" | "COMPLETED";

type Quotation = {
    id: string;
    projectId: string;
    sequence: number;
    fiscalYear: string;
    reference?: string | null;
    name: string;
    description?: string | null;
    contactId: string;
    status: QuotationStatus;
    isAcceptedByCustomer: boolean;
    subTotal: number;
    totalTax: number;
    totalDiscount: number;
    extraCharges: number;
    totalAmount: number;
    createdAt: string;
    dueDate?: string | null;
    terms?: string | null;
    updatedAt: string;
    contact?: {
        name: string;
        email?: string | null;
        phone?: string | null;
        address?: string | null;
        pan?: string | null;
    };
    project?: {
        id: string;
        name: string;
        description?: string | null;
        contact?: string | null;
        pan?: string | null;
        logo?: string | null;
    };
    lines?: {
        id: string;
        name: string;
        description?: string | null;
        quantity: number;
        rate: number;
        discount: number;
        taxRate: string;
        taxAmount: number;
        totalAmount: number;
    }[];
    charges?: {
        name: string;
        amount: number;
        type: string;
    }[];
};

export default function PublicQuotationDetailPage() {
    const { quotationId } = useParams<{ quotationId: string }>();

    const [quotation, setQuotation] = useState<Quotation | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
    const [password, setPassword] = useState("");
    const [approving, setApproving] = useState(false);

    const loadQuotation = async () => {
        if (!quotationId) return;

        try {
            setLoading(true);
            setError(null);
            const response = await apiClient.get(`/public/quotation/${quotationId}`);
            setQuotation(response.data.data);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to fetch Quotation details.");
            setQuotation(null);
        } finally {
            setLoading(false);
        }
    };

    const handleApproveQuotation = async () => {
        if (!quotationId) return;

        try {
            setApproving(true);
            await apiClient.post(`/public/quotation/${quotationId}/approve`, { password });
            await loadQuotation(); // Refresh the quotation details after approval
            setIsApproveDialogOpen(false);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to approve the Quotation.");
        } finally {
            setApproving(false);
            // setIsApproveDialogOpen(false);
        }
    };

    useEffect(() => {
        void loadQuotation();
    }, [quotationId]);

    const handlePrintOrDownload = (isDownload: boolean) => {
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
                value:
                    quotation.reference || String(quotation.sequence) || quotation.id.slice(0, 8),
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
            quotation.lines?.map((line) => [
                sn++,
                "", // HS Code — not stored, leave blank
                line.description ? `${line.name}\n${line.description}` : line.name,
                `${line.quantity.toFixed(2)} Pcs`,
                fmt(line.rate),
                line.discount > 0 ? fmt(line.discount) : "",
                fmt(line.totalAmount),
            ]) || [];

        // Total quantity
        const totalQty = (quotation.lines || []).reduce((acc, l) => acc + l.quantity, 0);

        // Summary rows
        const summaryRows = [
            { label: "Subtotal", value: fmt(quotation.subTotal + quotation.totalDiscount) },
            { label: "Taxable Amount", value: fmt(quotation.subTotal) },
            { label: "VAT (13%)", value: fmt(quotation.totalTax) },
            ...(quotation.extraCharges > 0
                ? [{ label: "Extra Charges", value: fmt(quotation.extraCharges) }]
                : []),
            { label: "Grand Total", value: fmt(quotation.totalAmount), bold: true },
        ];

        generateFinAssistDocument({
            title: "Sales Quotation",
            filename: `QUOTATION_${quotation.reference || quotation.id.slice(0, 8)}.pdf`,
            project: quotation.project as any,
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

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto space-y-6 animate-pulse p-6 mt-10">
                <div className="flex justify-between border-b pb-6">
                    <div className="space-y-3">
                        <Skeleton className="h-10 w-64" />
                        <Skeleton className="h-5 w-48" />
                    </div>
                    <Skeleton className="h-10 w-32" />
                </div>
                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 space-y-6">
                        <Skeleton className="h-60" />
                    </div>
                    <Skeleton className="h-80" />
                </div>
            </div>
        );
    }

    if (!quotation) {
        return (
            <div className="max-w-xl mx-auto space-y-6 p-6 mt-20 text-center">
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 py-16 px-4">
                    <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
                    <h3 className="text-xl font-bold text-slate-900">Quotation Not Found</h3>
                    <p className="mt-2 text-sm text-slate-500 max-w-sm">
                        {error ||
                            "The sales quotation details could not be found or has been removed."}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 mt-4 sm:mt-8">
            {/* Top branding / organization header */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-slate-200 pb-6">
                <div>
                    <div className="flex items-center gap-2 text-[#0f2c75] font-bold text-xl mb-1">
                        <FileText className="h-6 w-6" />
                        <span>Sales Quotation</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                        {quotation.reference || quotation.name}
                    </h1>
                    <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-slate-500">
                        <span className="flex items-center gap-1.5">
                            <Calendar className="h-4 w-4" />
                            Date: {formatDateTime(quotation.createdAt)}
                        </span>
                        {quotation.dueDate && (
                            <span className="flex items-center gap-1.5">
                                <Calendar className="h-4 w-4" />
                                Valid Until: {formatDateTime(quotation.dueDate)}
                            </span>
                        )}
                        <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-700/10">
                            {quotation.status}
                        </span>
                    </div>
                </div>

                <div className="flex gap-2 w-full sm:w-auto">
                    {quotation.isAcceptedByCustomer ? (
                        <Button
                            variant="outline"
                            className="bg-[#0f2c75] text-white hover:bg-[#0f2c75]/90"
                            disabled
                        >
                            <Check className="mr-2 h-4 w-4" /> Accepted by Customer
                        </Button>
                    ) : (
                        <Button
                            variant="outline"
                            className="bg-[#0f2c75] text-white hover:bg-[#0f2c75]/90"
                            onClick={() => setIsApproveDialogOpen(true)}
                            disabled={quotation.status !== "APPROVED"}
                        >
                            <Check className="mr-2 h-4 w-4" /> Approve Quotation
                        </Button>
                    )}

                    <Button
                        variant="outline"
                        onClick={() => handlePrintOrDownload(false)}
                        className="flex-1 sm:flex-initial h-10 px-4 bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                        <Printer className="mr-2 h-4 w-4" /> Print
                    </Button>
                    <Button
                        onClick={() => handlePrintOrDownload(true)}
                        className="flex-1 sm:flex-initial h-10 px-4 bg-[#0f2c75] hover:bg-[#0f2c75]/90 text-white"
                    >
                        <Download className="mr-2 h-4 w-4" /> Download PDF
                    </Button>
                </div>
            </div>

            {/* Information Grid */}
            <div className="grid gap-6 md:grid-cols-2">
                {/* Issuer (Project/Company) Details */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                        Issued By
                    </h2>
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">
                            {quotation.project?.name || "Fin-Assist Organization"}
                        </h3>
                        {quotation.project?.description && (
                            <p className="text-sm text-slate-600 mt-1">
                                {quotation.project.description}
                            </p>
                        )}
                        <div className="mt-3 space-y-1 text-sm text-slate-500">
                            {quotation.project?.contact && (
                                <p>Phone: {quotation.project.contact}</p>
                            )}
                            {quotation.project?.pan && <p>PAN/Tax ID: {quotation.project.pan}</p>}
                        </div>
                    </div>
                </div>

                {/* Customer / Recipient Details */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                        Prepared For
                    </h2>
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">
                            {quotation.contact?.name || "Valued Customer"}
                        </h3>
                        <div className="mt-3 space-y-1 text-sm text-slate-500">
                            {quotation.contact?.email && <p>Email: {quotation.contact.email}</p>}
                            {quotation.contact?.phone && <p>Phone: {quotation.contact.phone}</p>}
                            {quotation.contact?.address && (
                                <p>Address: {quotation.contact.address}</p>
                            )}
                            {quotation.contact?.pan && <p>PAN/Tax ID: {quotation.contact.pan}</p>}
                        </div>
                    </div>
                </div>
            </div>

            {/* Line Items Table */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                <div className="p-5 border-b border-slate-200">
                    <h2 className="text-lg font-semibold text-slate-900">Line Items</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-500">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-700 border-b border-slate-200">
                            <tr>
                                <th scope="col" className="px-6 py-4">
                                    Item & Description
                                </th>
                                <th scope="col" className="px-6 py-4 text-right">
                                    Qty
                                </th>
                                <th scope="col" className="px-6 py-4 text-right">
                                    Rate
                                </th>
                                <th scope="col" className="px-6 py-4 text-right">
                                    Discount
                                </th>
                                <th scope="col" className="px-6 py-4 text-right">
                                    Tax (VAT)
                                </th>
                                <th scope="col" className="px-6 py-4 text-right">
                                    Total
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {quotation.lines?.map((line, idx) => (
                                <tr key={line.id || idx} className="hover:bg-slate-50/50">
                                    <td className="px-6 py-4">
                                        <div className="font-semibold text-slate-900">
                                            {line.name}
                                        </div>
                                        {line.description && (
                                            <div className="text-xs text-slate-400 mt-0.5">
                                                {line.description}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right">{line.quantity}</td>
                                    <td className="px-6 py-4 text-right">
                                        {formatAmount(line.rate)}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {formatAmount(line.discount)}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {formatAmount(line.taxAmount)}
                                    </td>
                                    <td className="px-6 py-4 text-right font-medium text-slate-900">
                                        {formatAmount(line.totalAmount)}
                                    </td>
                                </tr>
                            ))}
                            {(!quotation.lines || quotation.lines.length === 0) && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-6 py-8 text-center text-slate-400 italic"
                                    >
                                        No items in this quotation.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Financial Summary & Additional Details Grid */}
            <div className="grid gap-6 lg:grid-cols-3 items-start">
                <div className="lg:col-span-2 space-y-6">
                    {/* Quotation description / notes if any */}
                    {quotation.description && (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h3 className="font-semibold text-slate-900 mb-2">
                                Additional Notes
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                                {quotation.description}
                            </p>
                        </div>
                    )}

                    {quotation.terms && (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h3 className="font-semibold text-slate-900 mb-2">
                                Terms & Conditions
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                                {quotation.terms}
                            </p>
                        </div>
                    )}
                </div>

                {/* Pricing Summary Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-bold text-slate-900 pb-4 border-b border-slate-200">
                        Financial Summary
                    </h2>
                    <div className="mt-4 space-y-3 text-sm text-slate-600">
                        <div className="flex justify-between">
                            <span>Gross Subtotal</span>
                            <span>
                                {formatAmount(quotation.subTotal + quotation.totalDiscount)}
                            </span>
                        </div>
                        {quotation.totalDiscount > 0 && (
                            <div className="flex justify-between text-red-600">
                                <span>Discount</span>
                                <span>-{formatAmount(quotation.totalDiscount)}</span>
                            </div>
                        )}
                        <div className="flex justify-between border-t border-slate-100 pt-2 font-medium text-slate-950">
                            <span>Net Subtotal</span>
                            <span>{formatAmount(quotation.subTotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>VAT (13%)</span>
                            <span>{formatAmount(quotation.totalTax)}</span>
                        </div>
                        {quotation.extraCharges > 0 && (
                            <div className="flex justify-between">
                                <span>Extra Charges</span>
                                <span>{formatAmount(quotation.extraCharges)}</span>
                            </div>
                        )}
                        <div className="my-2 border-t border-slate-200"></div>
                        <div className="flex justify-between items-end">
                            <span className="text-base font-bold text-slate-950">Total Amount</span>
                            <span className="text-xl font-extrabold text-[#0f2c75]">
                                {formatAmount(quotation.totalAmount)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer info branding */}
            <div className="text-center text-xs text-slate-400 pt-8 border-t border-slate-100">
                <p>
                    Sent through Fin-Assist ERP.{" "}
                    <a
                        href="https://fin-assist.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline font-medium text-slate-500"
                    >
                        https://fin-assist.com
                    </a>
                </p>
            </div>

            <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Approve Quotation</DialogTitle>
                        <DialogDescription>
                            Please enter your password to approve this quotation.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-4">
                        <input
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-[#0f2c75] focus:ring focus:ring-[#0f2c75]/50"
                        />
                    </div>
                    {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
                    <div className="mt-6 flex justify-end gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setIsApproveDialogOpen(false)}
                            disabled={approving}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleApproveQuotation}
                            disabled={approving || password.trim() === ""}
                        >
                            {approving ? "Approving..." : "Approve"}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
