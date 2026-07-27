import type { Contact } from "./contact";

export type AccountType = "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";

export type AccountSubType =
    | "CURRENT_ASSET"
    | "NON_CURRENT_ASSET"
    | "CURRENT_LIABILITY"
    | "NON_CURRENT_LIABILITY"
    | "EQUITY"
    | "INCOME"
    | "DIRECT_EXPENSE"
    | "INDIRECT_EXPENSE";

export type JournalEntryType =
    | "GENERAL"
    | "SALE"
    | "PURCHASE"
    | "CUSTOMER_PAYMENT"
    | "SUPPLIER_PAYMENT"
    | "CREDIT_NOTE"
    | "DEBIT_NOTE"
    | "INCOME"
    | "EXPENSE"
    | "STOCK_ADJUSTMENT"
    | "STOCK_TRANSFER"
    | "STOCK_OPENING"
    | "CHEQUE"
    | "QUICK_PAYMENT"
    | "INVENTORY_CAPITALIZATION"
    | "EXPENSE_CAPITALIZATION"
    | "ACCOUNT_OPENING"
    | "ACCOUNT_ADJUSTMENT"
    | "PRODUCTION_WORK_ORDER"
    ;

export type JournalStatus = "DRAFT" | "POSTED" | "VOID";

export type CashAccountType = "CASH_ON_HAND" | "BANK_ACCOUNT" | "BANK_OD";

export interface Account {
    id: string;
    projectId: string;
    name: string;
    description?: string | null;
    code: number;
    type: AccountType;
    subType: AccountSubType;

    totalDebits: number;
    totalCredits: number;

    totalOpeningDebits: number;
    totalOpeningCredits: number;

    contactId?: string | null;
    parentAccountId?: string | null;
    isLeaf: boolean;
    isCapitalized: boolean;

    cashAccountType?: CashAccountType | null;

    // for bank accounts
    odLimit?: number | null; // Overdraft limit
    interestRate: number; // Annual interest rate for overdraft
    accumulatedInterest: number; // To track interest accrued on bank accounts

    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;

    contact?: Contact;
    openingBalances?: AccountOpeningBalance[];
}

export interface AccountOpeningBalance {
    id: string;
    projectId: string;
    accountId: string;
    debit: number;
    credit: number;
    notes?: string | null;
    createdAt: string;
    updatedAt: string;

    account?: Account;
}

export interface JournalEntry {
    id: string;
    projectId: string;

    name: string;
    description?: string | null;
    amount: number;
    attachments?: string[] | null;

    status: JournalStatus;
    type: JournalEntryType;

    createdById: string;

    sourceId?: string | null;
    sourceName?: string | null;

    createdAt: string;
    updatedAt: string;

    lines?: JournalLine[];
}

export interface JournalLine {
    id: string;
    projectId: string;
    journalEntryId: string;
    accountId: string;
    contactId?: string | null;
    debit: number;
    credit: number;
    description?: string | null;
    createdAt: string;

    journalEntry?: JournalEntry;
    account?: Account;
    contact?: Contact;
}

export type ChequeType = "INBOUND" | "OUTBOUND";

export type ChequeStatus = "DRAFT" | "CLEARED" | "BOUNCED" | "CANCELLED";

export interface ChequeRegisterEntry {
    id: string;
    projectId: string;

    name: string;
    description?: string | null;

    type: ChequeType;
    status: ChequeStatus;

    amount: number;
    attachments?: string[] | null;

    contactId: string;

    issueDate: string;
    expectedClearDate?: string | null;
    actualClearDate?: string | null;

    journalEntryId?: string | null;
    bankAccountId?: string | null;

    bankName?: string | null;
    accountHolderName?: string | null;
    accountNumber?: string | null;

    createdAt: string;
    updatedAt: string;

    contact?: Contact;
    bankAccount?: Account;
    journalEntry?: JournalEntry;
}

type AccountTypeOptions = {
    value: AccountType;
    label: string;
    subTypes: {
        value: AccountSubType;
        label: string;
    }[];
};

export const ACCOUNT_TYPE_OPTIONS: AccountTypeOptions[] = [
    {
        value: "ASSET",
        label: "Asset",
        subTypes: [
            { value: "CURRENT_ASSET", label: "Current Asset" },
            { value: "NON_CURRENT_ASSET", label: "Non-Current Asset" },
        ],
    },
    {
        value: "LIABILITY",
        label: "Liability",
        subTypes: [
            { value: "CURRENT_LIABILITY", label: "Current Liability" },
            { value: "NON_CURRENT_LIABILITY", label: "Non-Current Liability" },
        ],
    },
    {
        value: "EQUITY",
        label: "Equity",
        subTypes: [{ value: "EQUITY", label: "Equity" }],
    },
    {
        value: "INCOME",
        label: "Income",
        subTypes: [{ value: "INCOME", label: "Income" }],
    },
    {
        value: "EXPENSE",
        label: "Expense",
        subTypes: [
            { value: "DIRECT_EXPENSE", label: "Direct Expense" },
            { value: "INDIRECT_EXPENSE", label: "Indirect Expense" },
        ],
    },
];
