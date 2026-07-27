import * as React from "react";
import { DetailCard } from "./detail-card";
import { cn } from "@/lib/utils";

export type BalanceRow = { label: string; value: string };

interface BalanceCardProps {
    /** Card heading — a plain string or a node (e.g. a ProjectLink to the underlying account). */
    title: React.ReactNode;
    /** Optional icon rendered on the right of the header. */
    icon?: React.ReactNode;
    /** Optional small pill rendered on the right of the header (used when there is no icon). */
    badge?: string;
    /** Debit / credit style rows shown above the net line. */
    rows: BalanceRow[];
    /** Label for the summary line (e.g. "Net AR", "Opening Balance"). */
    totalLabel: React.ReactNode;
    totalValue: string;
    /** Render the net value large (24px) — used for the primary balance on a card. */
    emphasize?: boolean;
    /** Text-color class for the net value. */
    totalTone?: string;
}

/**
 * Compact ledger-balance card: an uppercase title, a set of debit/credit rows, and a
 * highlighted net line. Shared by the account and contact detail sidebars.
 */
export function BalanceCard({
    title,
    icon,
    badge,
    rows,
    totalLabel,
    totalValue,
    emphasize = false,
    totalTone = "text-gray-900",
}: BalanceCardProps) {
    return (
        <DetailCard>
            <div className="mb-4 flex items-center justify-between gap-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {title}
                </div>
                {icon ? (
                    <span className="text-gray-400">{icon}</span>
                ) : badge ? (
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
                        {badge}
                    </span>
                ) : null}
            </div>

            <div className="flex flex-col gap-2 border-b border-gray-100 pb-3">
                {rows.map((row, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">{row.label}</span>
                        <span className="font-mono text-gray-900">{row.value}</span>
                    </div>
                ))}
            </div>

            <div className="flex items-center justify-between pt-3">
                <span className="text-sm font-semibold text-gray-900">{totalLabel}</span>
                <span
                    className={cn(
                        "font-mono font-bold tracking-tight",
                        emphasize ? "text-2xl" : "text-base",
                        totalTone,
                    )}
                >
                    {totalValue}
                </span>
            </div>
        </DetailCard>
    );
}
