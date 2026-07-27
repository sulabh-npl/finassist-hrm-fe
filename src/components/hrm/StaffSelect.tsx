import { useEffect, useState } from "react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useProject } from "@/providers/project-provider";
import { employeesApi } from "@/utils/hrmApi";

const UNASSIGNED = "__unassigned__";

type AssignableEmployee = {
    id: string;
    name: string;
    jobTitle: string;
    departmentId: string;
};

type StaffSelectProps = {
    projectId: string;
    value: string | null | undefined;
    onChange: (staffId: string | null) => void;
    departmentId?: string;
    placeholder?: string;
    disabled?: boolean;
    allowClear?: boolean;
    className?: string;
};

// Assigns HRM employees (EmployeeDirectory.id) to restaurant/kitchen entities.
// Degrades to a disabled, labeled control when HRM isn't enabled for the
// project, or while loading/erroring/empty - never breaks the parent form.
export function StaffSelect({
    projectId,
    value,
    onChange,
    departmentId,
    placeholder = "Select staff member",
    disabled = false,
    allowClear = true,
    className,
}: StaffSelectProps) {
    const { project } = useProject();
    const hrmEnabled = project?.isHRMEnabled ?? false;

    const [staff, setStaff] = useState<AssignableEmployee[]>([]);
    const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");

    useEffect(() => {
        if (!hrmEnabled || !projectId) return;
        let ignore = false;
        setStatus("loading");
        employeesApi
            .listAssignable(projectId, departmentId ? { departmentId } : undefined)
            .then((res) => {
                if (ignore) return;
                setStaff(res.data?.data || []);
                setStatus("ready");
            })
            .catch((err) => {
                console.error("[StaffSelect] Failed to load assignable staff:", err);
                if (ignore) return;
                setStaff([]);
                setStatus("error");
            });
        return () => {
            ignore = true;
        };
    }, [hrmEnabled, projectId, departmentId]);

    if (!hrmEnabled) {
        return (
            <Select disabled>
                <SelectTrigger className={className}>
                    <SelectValue placeholder="HRM not enabled for this project" />
                </SelectTrigger>
                <SelectContent />
            </Select>
        );
    }

    const isDisabled = disabled || status === "loading" || status === "error" || (status === "ready" && staff.length === 0);
    const effectivePlaceholder =
        status === "loading"
            ? "Loading staff..."
            : status === "error"
              ? "Unable to load staff — try again later"
              : status === "ready" && staff.length === 0
                ? "No staff found"
                : placeholder;

    return (
        <Select
            disabled={isDisabled}
            value={value ?? undefined}
            onValueChange={(v) => onChange(v === UNASSIGNED ? null : v)}
        >
            <SelectTrigger className={className}>
                <SelectValue placeholder={effectivePlaceholder} />
            </SelectTrigger>
            <SelectContent>
                {allowClear && (
                    <SelectItem value={UNASSIGNED}>— Unassigned —</SelectItem>
                )}
                {staff.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                        {s.name} — {s.jobTitle}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
