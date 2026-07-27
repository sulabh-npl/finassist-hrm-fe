import { Loader2 } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { ProjectRole } from "@/types/project";

interface RoleSelectProps {
    value?: string | null;
    onValueChange: (value: string | null) => void;
    disabled?: boolean;
    placeholder?: string;
    showNone?: boolean;
    roles: ProjectRole[];
    loading?: boolean;
}

export function RoleSelect({
    value,
    onValueChange,
    disabled,
    placeholder = "Select role",
    showNone = true,
    roles,
    loading = false,
}: RoleSelectProps) {
    return (
        <Select
            value={value || (showNone ? "none" : undefined)}
            onValueChange={(val) => onValueChange(val === "none" ? null : val)}
            disabled={disabled || loading}
        >
            <SelectTrigger className="w-full">
                {loading ? (
                    <div className="flex items-center gap-2">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span className="text-slate-400">Loading roles...</span>
                    </div>
                ) : (
                    <SelectValue placeholder={placeholder} />
                )}
            </SelectTrigger>
            <SelectContent>
                {showNone && <SelectItem value="none">No custom role</SelectItem>}
                {roles?.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                        {role.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}



