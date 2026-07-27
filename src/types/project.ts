import type { Partner, User } from "./main";

export type ProjectStatus = "ACTIVE" | "DELETED" | "EXPIRED" | "ARCHIVED";

export type Project = {
    id: string;
    name: string;

    description?: string | null;
    logo?: string | null;
    contact?: string | null;
    pan?: string | null;
    domain?: string | null;

    status: ProjectStatus;
    partner?: Partner | null;

    // Feature Available Flags
    allowEditing: boolean;
    isHRMEnabled: boolean;
    isInventoryEnabled: boolean;
    isSalesEnabled: boolean;
    isPurchaseEnabled: boolean;
    isAccountingEnabled: boolean;
    isHotelEnabled: boolean;
    isKitchenEnabled: boolean;
    isRestaurantEnabled: boolean;

    // Sales and Purchase
    quotationTerms?: string | null;
    invoiceTerms?: string | null;

    // Inventory
    inventoryDepreciationRate: number;

    createdAt: string;
    updatedAt: string;
};

export type AccessLevel = "OWNER" | "ADMIN" | "STAFF";

export type ProjectAccess = {
    id: string;

    projectId: string;
    project?: Project;

    userId: string;
    user?: User;

    roleId?: string | null;
    role?: ProjectRole | null;

    accessLevel: AccessLevel;

    createdAt: string;
    updatedAt: string;
};

export type ProjectWithAccess = Project & {
    accessLevel: AccessLevel;
};

export type InviteStatus = "PENDING" | "ACCEPTED" | "DECLINED" | "CANCELLED" | "EXPIRED";

export type ProjectInvite = {
    id: string;

    projectId: string;
    project?: Project;

    status: InviteStatus;

    roleId?: string | null;
    role?: ProjectRole | null;

    email: string;

    expiresAt: string;
    createdAt: string;
    updatedAt: string;

    invitedBy?: User; // Preserved from previous type
};

export type ProjectPermission =
    // General
    | "VIEW_CONTACT"
    | "MANAGE_CONTACT"

    // Sales
    | "VIEW_SALE"
    | "MANAGE_SALE"
    | "VIEW_QUOTATION"
    | "MANAGE_QUOTATION"
    | "VIEW_POS"
    | "MANAGE_POS"
    | "VIEW_CUSTOMER_PAYMENT"
    | "MANAGE_CUSTOMER_PAYMENT"
    | "VIEW_INCOME"
    | "MANAGE_INCOME"
    | "VIEW_CREDIT_NOTE"
    | "MANAGE_CREDIT_NOTE"

    // Purchase
    | "VIEW_PURCHASE"
    | "MANAGE_PURCHASE"
    | "VIEW_SUPPLIER_PAYMENT"
    | "MANAGE_SUPPLIER_PAYMENT"
    | "VIEW_EXPENSE"
    | "MANAGE_EXPENSE"
    | "VIEW_DEBIT_NOTE"
    | "MANAGE_DEBIT_NOTE"

    // Inventory
    | "VIEW_CATEGORY"
    | "MANAGE_CATEGORY"
    | "VIEW_UNIT"
    | "MANAGE_UNIT"
    | "VIEW_PRODUCT"
    | "MANAGE_PRODUCT"
    | "VIEW_LOCATION"
    | "MANAGE_LOCATION"
    | "VIEW_STOCK_TRANSFER"
    | "MANAGE_STOCK_TRANSFER"
    | "VIEW_STOCK_ADJUSTMENT"
    | "MANAGE_STOCK_ADJUSTMENT"
    | "VIEW_INVENTORY"
    | "MANAGE_INVENTORY"

    // Accounting
    | "VIEW_ACCOUNT"
    | "MANAGE_ACCOUNT"
    | "VIEW_JOURNAL_ENTRY"
    | "MANAGE_JOURNAL_ENTRY"
    | "VIEW_CHEQUE"
    | "MANAGE_CHEQUE"
    | "VIEW_QUICK_PAYMENT"
    | "MANAGE_QUICK_PAYMENT"
    | "VIEW_RECURRING_TRANSACTION"
    | "MANAGE_RECURRING_TRANSACTION"

    // REPORT
    | "VIEW_REPORT"

    // ADMIN
    | "VIEW_USER"
    | "MANAGE_USER"
    | "VIEW_ROLES"
    | "MANAGE_ROLES"
    | "VIEW_PROJECT_INFO"
    | "MANAGE_PROJECT_INFO"
    | "MANAGE_BULK_IMPORT"
    | "ACCOUNT_OPENING_BALANCE"
    | "INVENTORY_OPENING_BALANCE"
    | "VIEW_AUDIT_LOGS";

export type ProjectRole = {
    id: string;
    name: string;

    projectId: string;
    project?: Project;

    allowedLocations: string[];
    allowAllLocations: boolean;

    access: ProjectPermission[];

    createdAt: string;
    updatedAt: string;
};

export type AuditAction = "CREATE" | "UPDATE" | "DELETE" | "OTHER";

export type ProjectEntity =
    | "GENERAL"
    | "PROJECT"
    | "CONTACT"
    | "INVITE"
    | "USER"
    | "ROLE"
    | "CATEGORY"
    | "UNIT"
    | "PRODUCT"
    | "SKU"
    | "LOCATION"
    | "STOCK_TRANSFER"
    | "STOCK_ADJUSTMENT"
    | "SKU_BATCH"
    | "SKU_INSTANCE"
    | "INVENTORY_OPENING"
    | "ORDER"
    | "QUOTATION"
    | "ORDER_REQUEST"
    | "PAYMENT"
    | "POS"
    | "CREDIT_NOTE"
    | "INCOME_EXPENSE"
    | "ACCOUNT"
    | "JOURNAL_ENTRY"
    | "QUICK_PAYMENT"
    | "CHEQUE"
    | "RECURRING_TRANSACTION"
    | "ACCOUNT_OPENING";

export type AuditLog = {
    id: string;

    projectId: string;
    project?: Project;

    userId?: string | null;
    user?: User | null;

    description?: string | null;
    action: AuditAction;

    entity: ProjectEntity;
    entityId: string;
    entityName: string;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    oldValue: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    newValue: any;

    createdAt: string;
};

export type Notification = {
    id: string;

    projectId: string;
    project?: Project;

    title: string;
    message: string;

    referenceType: ProjectEntity;
    referenceId?: string | null;
    referenceName?: string | null;

    createdAt: string;
};

export type NotificationDelivery = {
    id: string;

    notificationId: string;
    notification?: Notification;

    projectId: string;
    project?: Project;

    userId: string;
    user?: User;

    readAt?: string | null;
    archivedAt?: string | null;
    createdAt: string;
};
