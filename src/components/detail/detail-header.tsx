import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface DetailHeaderProps {
    /** Destination for the "Back to …" link. */
    backTo: string;
    /** Label for the back link, e.g. "Back to Orders". */
    backLabel: string;
    /** Main page title (usually the document reference/name). */
    title: React.ReactNode;
    /** Meta row content — dates, status badges, etc. Rendered in a wrapping flex row. */
    meta?: React.ReactNode;
    /** Optional secondary line rendered under the meta row (e.g. a description). */
    subtitle?: React.ReactNode;
    /** Right-aligned action controls (primary buttons, dropdown menu). */
    actions?: React.ReactNode;
    className?: string;
}

/**
 * Shared top area for detail pages: a back link followed by a header row containing
 * the title + meta on the left and action controls on the right. Stacks on mobile.
 */
export function DetailHeader({
    backTo,
    backLabel,
    title,
    meta,
    subtitle,
    actions,
    className,
}: DetailHeaderProps) {
    return (
        <div className={cn("space-y-2", className)}>
            <Link
                to={backTo}
                className="inline-flex items-center text-sm text-gray-500 transition-colors hover:text-gray-900"
            >
                <ArrowLeft className="mr-2 h-4 w-4" />
                {backLabel}
            </Link>

            <div className="flex flex-col gap-4 border-b border-gray-200 pb-6 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                    <h1 className="mb-3 text-3xl font-bold tracking-tight text-gray-900">
                        {title}
                    </h1>
                    {meta && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-500">
                            {meta}
                        </div>
                    )}
                    {subtitle && (
                        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-gray-500">
                            {subtitle}
                        </p>
                    )}
                </div>

                {actions && <div className="flex items-center gap-3">{actions}</div>}
            </div>
        </div>
    );
}

/** Small icon + text item for the header meta row (e.g. a date). */
export function MetaItem({
    icon,
    children,
}: {
    icon?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <span className="flex items-center gap-1.5 text-sm font-medium text-gray-500">
            {icon}
            {children}
        </span>
    );
}
