import { Link } from "react-router-dom";
import { User, Package, Wallet, HelpCircle } from "lucide-react";
import { useProject } from "@/providers/project-provider";
import type { ReferenceType } from "../api";
import { cn } from "@/lib/utils";

interface EntityLinkProps {
    type: ReferenceType | null;
    id: string | null;
    className?: string;
    showIcon?: boolean;
}

export function EntityLink({ type, id, className, showIcon = true }: EntityLinkProps) {
    const { projectId } = useProject();

    if (!type || !id || !projectId) {
        return <span className="text-slate-400">-</span>;
    }

    let href = "";
    let label = "";
    let Icon = HelpCircle;

    switch (type) {
        case "CONTACT":
            href = `/dash/projects/${projectId}/sales/customers/${id}`;
            label = "View Contact";
            Icon = User;
            break;
        case "ACCOUNT":
            href = `/dash/projects/${projectId}/accounting/accounts/${id}`;
            label = "View Account";
            Icon = Wallet;
            break;
        case "PRODUCT":
            href = `/dash/projects/${projectId}/inventory/products/${id}`;
            label = "View Product";
            Icon = Package;
            break;
        default:
            return <span className="text-slate-500">{id}</span>;
    }

    return (
        <Link
            to={href}
            onClick={(e) => e.stopPropagation()}
            className={cn(
                "inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors",
                className,
            )}
        >
            {showIcon && <Icon className="h-3.5 w-3.5" />}
            <span>{label}</span>
        </Link>
    );
}
