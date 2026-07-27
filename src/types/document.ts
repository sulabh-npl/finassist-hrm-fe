import type { Project } from "./project";
import type { User } from "./main";
import type { Contact } from "./contact";
import type { Account, JournalEntry } from "./account";
import type { Location, ProductTaxRate, SKU, SKUBatch, SKUInstance, DocumentStatus } from "./inventory";

export type DocumentType =
    | "SALE"
    | "PURCHASE"
    | "CREDIT_NOTE"
    | "DEBIT_NOTE"
    | "QUOTATION"
    | "INCOME"
    | "EXPENSE";

export type DocumentReferenceEntity = "POS" | "QUOTATION" | "SALE" | "PURCHASE" | "RECURRING" | "STAY" | "TABLE_SESSION" | "PRODUCTION_WORK_ORDER";

export type DocumentEntry = {
    id: string;
    projectId: string;

    documentType: DocumentType;
    journalEntryId?: string | null;

    name: string;
    description?: string | null;

    locationId: string;
    contactId: string;

    status: DocumentStatus;

    subTotal: number;
    totalDiscount: number;
    taxableBase: number;
    nonTaxableBase: number;
    taxExemptBase: number;

    totalTax: number;
    totalCharges: number;

    grandTotal: number;

    attachments: string[];

    totalPaid: number;
    dueDate?: string | null;
    terms?: string | null;

    referenceEntity?: DocumentReferenceEntity | null;
    referenceId?: string | null;
    referenceName?: string | null;

    createdById?: string | null;
    createdAt: string;
    updatedAt: string;

    project?: Project;
    journalEntry?: JournalEntry | null;
    location?: Location;
    contact?: Contact;
    createdBy?: User | null;

    inventoryLineItems?: DocumentInventoryLineItem[];
    accountLineItems?: DocumentAccountLineItem[];
    charges?: DocumentCharge[];
    paymentAllocations?: DocumentPaymentAllocation[];
};

export type DocumentInventoryLineItem = {
    id: string;
    documentId: string;
    skuId: string;

    productCode?: string | null;
    hsCode?: string | null;

    name: string;
    description?: string | null;
    quantity: number;
    remainingQuantity: number;

    inventoryUnitCost: number;
    rate: number;
    discount: number;

    taxRate: ProductTaxRate;
    taxAmount: number;
    totalAmount: number;

    batchNumber?: string | null;
    expirationDate?: string | null;

    batchId?: string | null;
    instanceId?: string | null;
    serialNumber?: string | null;

    createdAt: string;
    updatedAt: string;

    document?: DocumentEntry;
    sku?: SKU;
    batch?: SKUBatch | null;
    instance?: SKUInstance | null;
};

export type DocumentAccountLineItem = {
    id: string;
    documentId: string;
    accountId: string;

    description?: string | null;

    baseAmount: number;
    taxRate: ProductTaxRate;
    taxAmount: number;
    totalAmount: number;

    createdAt: string;
    updatedAt: string;

    document?: DocumentEntry;
    account?: Account;
};

export type DocumentCharge = {
    id: string;
    documentId: string;
    chargeAccountId?: string | null;

    name: string;

    baseAmount: number;
    taxRate: ProductTaxRate;
    taxAmount: number;
    totalAmount: number;

    capitalizeToInventory: boolean;

    createdAt: string;
    updatedAt: string;

    document?: DocumentEntry;
    chargeAccount?: Account | null;
};

export type DocumentPaymentType = "CUSTOMER" | "SUPPLIER";

export type DocumentPaymentStatus = "DRAFT" | "POSTED" | "VOID";

export type DocumentPayment = {
    id: string;
    projectId: string;
    contactId: string;
    journalEntryId?: string | null;

    paymentType: DocumentPaymentType;
    status: DocumentPaymentStatus;

    cashAmount: number;
    tdsAmount: number;
    tdsCategory?: string | null;

    paymentDate: string;
    totalAmount: number;
    allocatedAmount: number;

    referenceEntity?: DocumentReferenceEntity | null;
    referenceId?: string | null;
    referenceName?: string | null;

    name: string;
    description?: string | null;

    attachments: string[];

    cashAccountId: string;

    createdAt: string;
    updatedAt: string;

    project?: Project;
    contact?: Contact;
    journalEntry?: JournalEntry | null;
    cashAccount?: Account;
    allocations?: DocumentPaymentAllocation[];
};

export type DocumentPaymentAllocation = {
    id: string;
    documentId: string;
    paymentId: string;
    amount: number;

    createdAt: string;
    updatedAt: string;

    document?: DocumentEntry;
    payment?: DocumentPayment;
};

export type POS = {
    id: string;
    projectId: string;
    locationId: string;

    name: string;
    description?: string | null;

    openingCash: number;
    closingCash?: number | null;
    closedAt?: string | null;

    primaryCashAccountId: string;
    createdById?: string | null;

    createdAt: string;
    updatedAt: string;

    project?: Project;
    location?: Location;
    primaryCashAccount?: Account;
    createdBy?: User | null;
};
