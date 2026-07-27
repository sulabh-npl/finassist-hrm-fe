import { Badge } from "@/components/ui/badge";
import { ENUM_CONFIGS } from "@/config/enums";
import { cn } from "@/lib/utils";

export type EnumType = keyof typeof ENUM_CONFIGS;

interface EnumBadgeProps {
    type: EnumType;
    value: string | boolean | null | undefined;
    className?: string;
    showEmpty?: boolean;
    label?: string;
}

export function EnumBadge({ type, value, className, showEmpty = true, label }: EnumBadgeProps) {
    if (value === null || value === undefined || value === "") {
        return showEmpty ? <span>-</span> : null;
    }

    const configKey = String(value);
    const config = ENUM_CONFIGS[type]?.[configKey];

    if (!config) {
        // Fallback for missing config: format the value nicely
        const displayLabel =
            label ||
            String(value)
                .replace(/_/g, " ")
                .toLowerCase()
                .replace(/\b\w/g, (c) => c.toUpperCase());

        return (
            <Badge variant="outline" className={cn("font-medium", className)}>
                {displayLabel}
            </Badge>
        );
    }

    return (
        <Badge
            variant="outline"
            className={cn("whitespace-nowrap font-medium", config.color, className)}
        >
            {label || config.label}
        </Badge>
    );
}
