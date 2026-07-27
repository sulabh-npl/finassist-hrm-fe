/**
 * Configuration for all enums in the application.
 * Defines labels and Tailwind CSS classes for consistent badge styling.
 */

export type EnumConfigItem = {
    label: string;
    color: string;
};

export type EnumConfigs = {
    [key: string]: {
        [value: string]: EnumConfigItem;
    };
};

export const ENUM_CONFIGS: EnumConfigs = {
    // Sales & Purchases
    PaymentStatus: {
        DRAFT: { label: "Draft", color: "border-amber-200 bg-amber-50 text-amber-700" },
        ISSUED: { label: "Issued", color: "border-sky-200 bg-sky-50 text-sky-700" },
        PARTIALLY_PAID: {
            label: "Partially Paid",
            color: "border-blue-200 bg-blue-50 text-blue-700",
        },
        PAID: { label: "Paid", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        CANCELLED: { label: "Cancelled", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    OrderStatus: {
        DRAFT: { label: "Draft", color: "border-amber-200 bg-amber-50 text-amber-700" },
        POSTED: { label: "Posted", color: "border-sky-200 bg-sky-50 text-sky-700" },
        CANCELLED: { label: "Cancelled", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    OrderType: {
        SALE: { label: "Sale", color: "border-indigo-200 bg-indigo-50 text-indigo-700" },
        PURCHASE: { label: "Purchase", color: "border-violet-200 bg-violet-50 text-violet-700" },
    },
    IncomeExpenseType: {
        INCOME: { label: "Income", color: "border-sky-200 bg-sky-50 text-sky-700" },
        EXPENSE: { label: "Expense", color: "border-amber-200 bg-amber-50 text-amber-700" },
    },
    RecurrenceInterval: {
        DAILY: { label: "Daily", color: "border-slate-200 bg-slate-50 text-slate-700" },
        WEEKLY: { label: "Weekly", color: "border-slate-200 bg-slate-50 text-slate-700" },
        MONTHLY: { label: "Monthly", color: "border-slate-200 bg-slate-50 text-slate-700" },
        YEARLY: { label: "Yearly", color: "border-slate-200 bg-slate-50 text-slate-700" },
    },
    ActiveStatus: {
        true: { label: "Active", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        false: { label: "Inactive", color: "border-slate-200 bg-slate-50 text-slate-600" },
    },
    PaymentMethod: {
        CASH: { label: "Cash", color: "border-slate-200 bg-slate-50 text-slate-700" },
        BANK_TRANSFER: {
            label: "Bank Transfer",
            color: "border-slate-200 bg-slate-50 text-slate-700",
        },
        CHEQUE: { label: "Cheque", color: "border-slate-200 bg-slate-50 text-slate-700" },
    },
    CreditNoteStatus: {
        DRAFT: { label: "Draft", color: "border-amber-200 bg-amber-50 text-amber-700" },
        POSTED: { label: "Posted", color: "border-sky-200 bg-sky-50 text-sky-700" },
        REFUNDED: { label: "Refunded", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
    },
    CreditNoteType: {
        SALE_RETURN: { label: "Sale Return", color: "border-slate-200 bg-slate-50 text-slate-700" },
        SALE_CANCELATION: {
            label: "Sale Cancellation",
            color: "border-slate-200 bg-slate-50 text-slate-700",
        },
        PURCHASE_RETURN: {
            label: "Purchase Return",
            color: "border-slate-200 bg-slate-50 text-slate-700",
        },
        PURCHASE_CANCELATION: {
            label: "Purchase Cancellation",
            color: "border-slate-200 bg-slate-50 text-slate-700",
        },
    },

    // Accounting
    AccountType: {
        ASSET: { label: "Asset", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        LIABILITY: { label: "Liability", color: "border-rose-200 bg-rose-50 text-rose-700" },
        EQUITY: { label: "Equity", color: "border-purple-200 bg-purple-50 text-purple-700" },
        INCOME: { label: "Income", color: "border-sky-200 bg-sky-50 text-sky-700" },
        EXPENSE: { label: "Expense", color: "border-amber-200 bg-amber-50 text-amber-700" },
    },
    AccountSubType: {
        CURRENT_ASSET: {
            label: "Current Asset",
            color: "border-emerald-200 bg-emerald-50 text-emerald-700",
        },
        NON_CURRENT_ASSET: {
            label: "Non-Current Asset",
            color: "border-emerald-200 bg-emerald-50 text-emerald-700",
        },
        CURRENT_LIABILITY: {
            label: "Current Liability",
            color: "border-rose-200 bg-rose-50 text-rose-700",
        },
        NON_CURRENT_LIABILITY: {
            label: "Non-Current Liability",
            color: "border-rose-200 bg-rose-50 text-rose-700",
        },
        EQUITY: { label: "Equity", color: "border-purple-200 bg-purple-50 text-purple-700" },
        INCOME: { label: "Income", color: "border-sky-200 bg-sky-50 text-sky-700" },
        DIRECT_EXPENSE: {
            label: "Direct Expense",
            color: "border-amber-200 bg-amber-50 text-amber-700",
        },
        INDIRECT_EXPENSE: {
            label: "Indirect Expense",
            color: "border-amber-200 bg-amber-50 text-amber-700",
        },
    },
    JournalStatus: {
        DRAFT: { label: "Draft", color: "border-slate-200 bg-slate-50 text-slate-700" },
        POSTED: { label: "Posted", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        VOID: { label: "Void", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    JournalEntryType: {
        GENERAL: { label: "General", color: "border-slate-200 bg-slate-50 text-slate-700" },
        SALES: { label: "Sales", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        PURCHASE: { label: "Purchase", color: "border-sky-200 bg-sky-50 text-sky-700" },
        PAYMENT: { label: "Payment", color: "border-rose-200 bg-rose-50 text-rose-700" },
        RECEIPT: { label: "Receipt", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        ADJUSTMENT: { label: "Adjustment", color: "border-amber-200 bg-amber-50 text-amber-700" },
        OPENING: { label: "Opening", color: "border-purple-200 bg-purple-50 text-purple-700" },
        CHEQUE: { label: "Cheque", color: "border-sky-200 bg-sky-50 text-sky-700" },
    },
    CashAccountType: {
        CASH_ON_HAND: {
            label: "Cash on Hand",
            color: "border-emerald-200 bg-emerald-50 text-emerald-700",
        },
        BANK_ACCOUNT: { label: "Bank Account", color: "border-sky-200 bg-sky-50 text-sky-700" },
        BANK_OD: { label: "Bank OD", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    ChequeType: {
        INBOUND: { label: "Inbound", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        OUTBOUND: { label: "Outbound", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    ChequeStatus: {
        DRAFT: { label: "Draft", color: "border-slate-200 bg-slate-50 text-slate-700" },
        CLEARED: { label: "Cleared", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        BOUNCED: { label: "Bounced", color: "border-rose-200 bg-rose-50 text-rose-700" },
        CANCELLED: { label: "Cancelled", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    RecurringTransactionFrequency: {
        DAILY: { label: "Daily", color: "border-sky-200 bg-sky-50 text-sky-700" },
        WEEKLY: { label: "Weekly", color: "border-purple-200 bg-purple-50 text-purple-700" },
        MONTHLY: { label: "Monthly", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        YEARLY: { label: "Yearly", color: "border-amber-200 bg-amber-50 text-amber-700" },
    },
    RecurringTransactionType: {
        INCOME: { label: "Income", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        EXPENSE: { label: "Expense", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },

    // Inventory
    StockAdjustmentType: {
        INCREASE: { label: "Increase", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        DECREASE: { label: "Decrease", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    StockLedgerEntryType: {
        IN: { label: "In", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        OUT: { label: "Out", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    StockLedgerEntryReferenceType: {
        SALE: { label: "Sale", color: "border-indigo-200 bg-indigo-50 text-indigo-700" },
        PURCHASE: { label: "Purchase", color: "border-violet-200 bg-violet-50 text-violet-700" },
        TRANSFER: { label: "Transfer", color: "border-sky-200 bg-sky-50 text-sky-700" },
        ADJUSTMENT: { label: "Adjustment", color: "border-amber-200 bg-amber-50 text-amber-700" },
    },
    POSStatus: {
        ACTIVE: { label: "Active", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        CLOSED: { label: "Closed", color: "border-slate-200 bg-slate-50 text-slate-700" },
    },
    UnitType: {
        COUNT: { label: "Count", color: "border-slate-200 bg-slate-50 text-slate-700" },
        WEIGHT: { label: "Weight", color: "border-sky-200 bg-sky-50 text-sky-700" },
        VOLUME: { label: "Volume", color: "border-purple-200 bg-purple-50 text-purple-700" },
        LENGTH: { label: "Length", color: "border-amber-200 bg-amber-50 text-amber-700" },
        AREA: { label: "Area", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    StockTrackingMethod: {
        LOCATION: { label: "By Location", color: "border-sky-200 bg-sky-50 text-sky-700" },
        GLOBAL: { label: "Global", color: "border-purple-200 bg-purple-50 text-purple-700" },
    },
    ProductValuationMethod: {
        FIFO: { label: "FIFO", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        LIFO: { label: "LIFO", color: "border-amber-200 bg-amber-50 text-amber-700" },
        AVERAGE_COST: { label: "Average Cost", color: "border-sky-200 bg-sky-50 text-sky-700" },
    },

    // Admin & Audit
    UserAccessLevel: {
        OWNER: { label: "Owner", color: "border-purple-200 bg-purple-50 text-purple-700" },
        ADMIN: { label: "Admin", color: "border-indigo-200 bg-indigo-50 text-indigo-700" },
        STAFF: { label: "Staff", color: "border-slate-200 bg-slate-50 text-slate-700" },
    },
    InviteStatus: {
        PENDING: { label: "Pending", color: "border-amber-200 bg-amber-50 text-amber-700" },
        ACCEPTED: { label: "Accepted", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        CANCELLED: { label: "Cancelled", color: "border-rose-200 bg-rose-50 text-rose-700" },
        EXPIRED: { label: "Expired", color: "border-slate-200 bg-slate-50 text-slate-700" },
    },
    AuditAction: {
        CREATE: { label: "Create", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        UPDATE: { label: "Update", color: "border-amber-200 bg-amber-50 text-amber-700" },
        DELETE: { label: "Delete", color: "border-rose-200 bg-rose-50 text-rose-700" },
        OTHER: { label: "Other", color: "border-slate-200 bg-slate-50 text-slate-700" },
    },
    AuditEntity: {
        PROJECT: { label: "Project", color: "border-indigo-200 bg-indigo-50 text-indigo-700" },
        CONTACT: { label: "Contact", color: "border-blue-200 bg-blue-50 text-blue-700" },
        CATEGORY: { label: "Category", color: "border-cyan-200 bg-cyan-50 text-cyan-700" },
        UNIT: { label: "Unit", color: "border-sky-200 bg-sky-50 text-sky-700" },
        PRODUCT: { label: "Product", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        SKU: { label: "SKU", color: "border-teal-200 bg-teal-50 text-teal-700" },
        LOCATION: { label: "Location", color: "border-orange-200 bg-orange-50 text-orange-700" },
        STOCK_TRANSFER: {
            label: "Stock Transfer",
            color: "border-violet-200 bg-violet-50 text-violet-700",
        },
        STOCK_ADJUSTMENT: {
            label: "Stock Adjustment",
            color: "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700",
        },
        ORDER: { label: "Order", color: "border-rose-200 bg-rose-50 text-rose-700" },
        PAYMENT: { label: "Payment", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        ACCOUNT: { label: "Account", color: "border-blue-200 bg-blue-50 text-blue-700" },
        JOURNAL_ENTRY: {
            label: "Journal Entry",
            color: "border-indigo-200 bg-indigo-50 text-indigo-700",
        },
        CHEQUE: { label: "Cheque", color: "border-cyan-200 bg-cyan-50 text-cyan-700" },
        RECURRING_TRANSACTION: {
            label: "Recurring",
            color: "border-violet-200 bg-violet-50 text-violet-700",
        },
        OTHER: { label: "Other", color: "border-slate-200 bg-slate-50 text-slate-700" },
    },
    ClearanceStatus: {
        true: { label: "Cleared", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        false: { label: "Pending", color: "border-amber-200 bg-amber-50 text-amber-700" },
    },

    // Utilities
    Boolean: {
        true: { label: "Yes", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        false: { label: "No", color: "border-slate-200 bg-slate-50 text-slate-700" },
    },
    IsActive: {
        true: { label: "Active", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        false: { label: "Inactive", color: "border-rose-200 bg-rose-50 text-rose-700" },
    },
    IsDefault: {
        true: { label: "Default", color: "border-emerald-200 bg-emerald-50 text-emerald-700" },
        false: { label: "Standard", color: "border-slate-200 bg-slate-50 text-slate-700" },
    },
};
