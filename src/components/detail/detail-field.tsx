import * as React from "react";
import { cn } from "@/lib/utils";

interface DetailFieldProps {
    /** Uppercase field label. */
    label: React.ReactNode;
    /** Optional icon shown before the label. */
    icon?: React.ReactNode;
    className?: string;
    children: React.ReactNode;
}

/**
 * Uppercase-label / value pair used inside the sidebar "details" cards of the detail pages.
 */
export function DetailField({ label, icon, className, children }: DetailFieldProps) {
    return (
        <div className={cn("space-y-1.5", className)}>
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-gray-500">
                {icon}
                {label}
            </p>
            <div className="text-sm font-medium text-gray-900">{children}</div>
        </div>
    );
}
