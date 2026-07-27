import * as React from "react";
import { Receipt } from "lucide-react";
import { DetailCard } from "./detail-card";
import { cn } from "@/lib/utils";

export type SummaryRowTone = "default" | "muted" | "negative" | "strong";

export interface SummaryRow {
    label: React.ReactNode;
    value: React.ReactNode;
    tone?: SummaryRowTone;
    /** Draw a divider above the row. */
    divider?: boolean;
    /** Indent the row (used for nested breakdowns like taxable / non-taxable base). */
    indent?: boolean;
}

interface FinancialSummaryProps {
    title?: string;
    icon?: React.ReactNode;
    rows: SummaryRow[];
    grandTotalLabel?: string;
    grandTotalValue: React.ReactNode;
    /** Optional highlighted paid / balance block below the grand total. */
    paidLabel?: string;
    paidValue?: React.ReactNode;
    balanceLabel?: string;
    balanceValue?: React.ReactNode;
    /** When true the balance value is styled as outstanding (red), otherwise settled (emerald). */
    balanceDue?: boolean;
    /** Optional footer content (e.g. a Print button). */
    footer?: React.ReactNode;
    className?: string;
}

const toneClass: Record<SummaryRowTone, string> = {
    default: "text-gray-900",
    muted: "text-gray-700",
    negative: "text-red-600",
    strong: "font-semibold text-gray-900",
};

/**
 * Sidebar financial summary card shared by the order / credit-note / income detail pages.
 * Renders a list of breakdown rows, a highlighted grand-total line, an optional paid /
 * balance block, and an optional footer action.
 */
export function FinancialSummary({
    title = "Financial Summary",
    icon = <Receipt className="h-4 w-4" />,
    rows,
    grandTotalLabel = "Grand Total",
    grandTotalValue,
    paidLabel = "Amount Paid",
    paidValue,
    balanceLabel = "Balance Due",
    balanceValue,
    balanceDue = false,
    footer,
    className,
}: FinancialSummaryProps) {
    const showPaymentBlock = paidValue !== undefined || balanceValue !== undefined;

    return (
        <DetailCard title={title} icon={icon} className={className}>
            <div className="flex flex-col gap-3">
                {rows.map((row, index) => (
                    <div
                        key={index}
                        className={cn(
                            "flex items-center justify-between text-sm",
                            row.divider && "border-t border-gray-100 pt-3",
                            row.indent && "pl-4",
                        )}
                    >
                        <span
                            className={cn(
                                "font-medium text-gray-500",
                                row.tone === "strong" && "font-semibold text-gray-900",
                            )}
                        >
                            {row.label}
                        </span>
                        <span
                            className={cn(
                                "font-mono",
                                toneClass[row.tone ?? "default"],
                            )}
                        >
                            {row.value}
                        </span>
                    </div>
                ))}

                <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                    <span className="text-base font-semibold text-gray-900">
                        {grandTotalLabel}
                    </span>
                    <span className="font-mono text-xl font-bold tracking-tight text-gray-900">
                        {grandTotalValue}
                    </span>
                </div>

                {showPaymentBlock && (
                    <div className="mt-4 flex flex-col gap-3 rounded-lg border border-gray-100 bg-[#f4f5f6] p-4">
                        {paidValue !== undefined && (
                            <div className="flex items-center justify-between text-sm">
                                <span className="font-medium text-gray-600">{paidLabel}</span>
                                <span className="font-mono font-medium text-gray-900">
                                    {paidValue}
                                </span>
                            </div>
                        )}
                        {balanceValue !== undefined && (
                            <div
                                className={cn(
                                    "flex items-center justify-between",
                                    paidValue !== undefined && "border-t border-gray-200 pt-3",
                                )}
                            >
                                <span className="text-sm font-semibold text-gray-900">
                                    {balanceLabel}
                                </span>
                                <span
                                    className={cn(
                                        "font-mono text-lg font-bold tracking-tight",
                                        balanceDue ? "text-red-700" : "text-emerald-700",
                                    )}
                                >
                                    {balanceValue}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {footer && <div className="mt-4">{footer}</div>}
            </div>
        </DetailCard>
    );
}
