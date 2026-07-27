import type { Contact } from "./contact";
import type { Account } from "./account";
import type { Location, ProductTaxRate } from "./inventory";

export type RecurringInterval = "DAILY" | "WEEKLY" | "MONTHLY";
export type RecurringType = "INCOME" | "EXPENSE";

export type RecurringTransaction = {
    id: string;
    projectId: string;

    name: string;
    description?: string | null;

    contactId: string;
    locationId: string;

    subTotal: number;
    totalDiscount: number;
    taxableBase: number;
    nonTaxableBase: number;
    taxExemptBase: number;

    totalTax: number;
    totalCharges: number;

    interval: RecurringInterval;
    type: RecurringType;
    isActive: boolean;
    nextDueDate: string;

    createdAt: string;
    updatedAt: string;

    contact?: Contact;
    location?: Location;
    lines?: RecurringLineItem[];
};

export type RecurringLineItem = {
    id: string;
    recurringTransactionId: string;
    accountId: string;

    description?: string | null;

    baseAmount: number;
    taxRate: ProductTaxRate;
    taxAmount: number;
    totalAmount: number;

    createdAt: string;
    updatedAt: string;

    account?: Account;
};
