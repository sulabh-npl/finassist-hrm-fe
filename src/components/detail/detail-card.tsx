import * as React from "react";
import { cn } from "@/lib/utils";

interface DetailCardProps {
    /** Section title shown in the tinted header bar. Omit to render a card with no header. */
    title?: React.ReactNode;
    /** Optional icon rendered before the title. */
    icon?: React.ReactNode;
    /** Optional element rendered on the right side of the header bar (e.g. an action button). */
    action?: React.ReactNode;
    /** When true, the body has no padding — use for cards whose body is a full-bleed table. */
    flush?: boolean;
    /** Extra classes for the outer <section>. */
    className?: string;
    /** Extra classes for the body wrapper. */
    bodyClassName?: string;
    children?: React.ReactNode;
}

/**
 * Card shell used across the order / credit-note / quotation / income detail pages.
 * Reproduces the Material-inspired mockup: rounded card, subtle border, and a tinted
 * section-header bar with an optional icon + right-aligned action slot.
 */
export function DetailCard({
    title,
    icon,
    action,
    flush = false,
    className,
    bodyClassName,
    children,
}: DetailCardProps) {
    return (
        <section
            className={cn(
                "rounded-lg border border-gray-200 bg-white flex flex-col overflow-hidden",
                className,
            )}
        >
            {(title || action) && (
                <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-[#f7f9fb] px-6 py-4">
                    {title ? (
                        <h2 className="flex items-center text-lg font-semibold text-gray-900">
                            {icon ? (
                                <span className="mr-2 flex h-4 w-4 items-center text-gray-400">
                                    {icon}
                                </span>
                            ) : null}
                            {title}
                        </h2>
                    ) : (
                        <span />
                    )}
                    {action}
                </div>
            )}
            <div className={cn(flush ? "" : "p-6", bodyClassName)}>{children}</div>
        </section>
    );
}
