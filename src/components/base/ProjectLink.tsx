import { useProject } from "@/providers/project-provider";
import { Link } from "react-router-dom";

export type LinkEntityType =
    | "SALE"
    | "PURCHASE"
    | "CUSTOMER"
    | "SUPPLIER"
    | "STAKEHOLDER"
    | "CONTACT"
    | "QUOTATION"
    | "CUSTOMER_PAYMENT"
    | "SUPPLIER_PAYMENT"
    | "CREDIT_NOTE"
    | "DEBIT_NOTE"
    | "LOCATION"
    | "ACCOUNT"
    | "POS"
    | "INCOME"
    | "EXPENSE"
    | "UNIT"
    | "PRODUCT"
    | "STOCK_ADJUSTMENT"
    | "STOCK_TRANSFER"
    | "JOURNAL_ENTRY"
    | "QUICK_PAYMENT"
    | "CHEQUE"
    | "GENERAL"
    | "STAY"
    | "TABLE_SESSION"
    | "RECURRING"
    | "OTHER"
    | "PRODUCTION_WORK_ORDER"
    ;

const LINK_ENTITY_TYPES: LinkEntityType[] = [
    "SALE",
    "PURCHASE",
    "CUSTOMER",
    "STAKEHOLDER",
    "CONTACT",
    "QUOTATION",
    "SUPPLIER",
    "CUSTOMER_PAYMENT",
    "SUPPLIER_PAYMENT",
    "CREDIT_NOTE",
    "DEBIT_NOTE",
    "LOCATION",
    "ACCOUNT",
    "POS",
    "INCOME",
    "EXPENSE",
    "UNIT",
    "PRODUCT",
    "STOCK_ADJUSTMENT",
    "STOCK_TRANSFER",
    "JOURNAL_ENTRY",
    "CHEQUE",
    "GENERAL",
    "QUICK_PAYMENT",
    "STAY",
    "TABLE_SESSION",
    "RECURRING",
    "PRODUCTION_WORK_ORDER"
];

const isLinkEntityType = (value: string): value is LinkEntityType => {
    return LINK_ENTITY_TYPES.includes(value as LinkEntityType);
};

interface ProjectLinkProps {
    children: React.ReactNode;
    type: LinkEntityType;
    entityId: string;
    title?: string;
}

export const getProjectLink = (projectId: string, type: LinkEntityType, entityId: string) => {
    const baseLink = `/dash/projects/${projectId}`;

    switch (type) {
        case "SALE":
            return `${baseLink}/sales/orders/${entityId}`;
        case "PURCHASE":
            return `${baseLink}/purchases/orders/${entityId}`;
        case "CUSTOMER":
            return `${baseLink}/sales/customers/${entityId}`;
        case "SUPPLIER":
            return `${baseLink}/purchases/suppliers/${entityId}`;
        case "STAKEHOLDER":
            return `${baseLink}/general/contacts/${entityId}`;
        case "CONTACT":
            return `${baseLink}/general/contacts/${entityId}`;
        case "QUOTATION":
            return `${baseLink}/sales/quotations/${entityId}`;
        case "CUSTOMER_PAYMENT":
            return `${baseLink}/sales/payments/${entityId}`;
        case "SUPPLIER_PAYMENT":
            return `${baseLink}/purchases/payments/${entityId}`;
        case "CREDIT_NOTE":
            return `${baseLink}/sales/credit-notes/${entityId}`;
        case "DEBIT_NOTE":
            return `${baseLink}/purchases/debit-notes/${entityId}`;
        case "LOCATION":
            return `${baseLink}/inventory/locations/${entityId}`;
        case "ACCOUNT":
            return `${baseLink}/accounting/accounts/${entityId}`;
        case "POS":
            return `${baseLink}/sales/pos/${entityId}`;
        case "INCOME":
            return `${baseLink}/sales/income/${entityId}`;
        case "EXPENSE":
            return `${baseLink}/purchases/expense/${entityId}`;
        case "UNIT":
            return `${baseLink}/inventory/units/${entityId}`;
        case "PRODUCT":
            return `${baseLink}/inventory/products/${entityId}`;
        case "STOCK_ADJUSTMENT":
            return `${baseLink}/inventory/stock-adjustments/${entityId}`;
        case "STOCK_TRANSFER":
            return `${baseLink}/inventory/stock-transfers/${entityId}`;
        case "JOURNAL_ENTRY":
            return `${baseLink}/accounting/journals/${entityId}`;
        case "CHEQUE":
            return `${baseLink}/accounting/cheques/${entityId}`;
        case "QUICK_PAYMENT":
            return `${baseLink}/accounting/payments/${entityId}`;
        case "PRODUCTION_WORK_ORDER":
            return `${baseLink}/inventory/production/${entityId}`;
        default:
            return `#`;
    }
};

export const ProjectLink = ({ children, type, entityId, title }: ProjectLinkProps) => {
    //    if type not in any of the above, return children without link

    const { projectId } = useProject();

    if (!isLinkEntityType(type)) {
        return <>{children}</>;
    }

    const href = getProjectLink(projectId || "", type, entityId);

    return (
        <Link
            to={href}
            className="hover:underline font-medium text-gray-900 hover:text-[#004D40] "
            title={title}
        >
            {children}
        </Link>
    );
};
