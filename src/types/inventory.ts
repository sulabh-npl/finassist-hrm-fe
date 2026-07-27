import type { Account, JournalEntry } from "./account";
import type { User } from "./main";

export type DocumentStatus = "DRAFT" | "PENDING" | "POSTED" | "APPROVED" | "CANCELLED";

export type ProductCategory = {
    id: string;
    projectId: string;
    name: string;
    code: string;
    description?: string | null;
    tags: string[];

    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;

    lastUpdatedMinSellingPrice: number;
    lastUpdatedSellingPrice: number;
    lastUpdatedDealerPrice: number;

    _count?: {
        products?: number;
    };
};

export type ProductTaxRate = "NO_TAX" | "ZERO_TAX" | "STANDARD_TAX";

export type UnitOfMeasureType = "COUNT" | "WEIGHT" | "VOLUME" | "LENGTH" | "AREA";

export type UnitOfMeasure = {
    id: string;
    projectId: string;
    name: string;
    description?: string | null;
    symbol: string;
    isDefault: boolean;
    type: UnitOfMeasureType;
    isBaseUnit: boolean;
    conversionFactor: number;
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;
};

export type StockTrackingMethod = "LOCATION" | "GLOBAL";
export type ProductValuationMethod = "FIFO" | "LIFO" | "AVERAGE_COST";

export type Product = {
    id: string;
    projectId: string;
    categoryId?: string | null;

    name: string;
    code: string;
    hsCode?: string | null;
    description?: string | null;
    taxRate: ProductTaxRate;
    slug: string;
    unitOfMeasureId?: string | null;
    imageUrls: string[];

    isActive: boolean;
    tags: string[];
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;

    category?: ProductCategory | null;
    unitOfMeasure?: UnitOfMeasure | null;
    skus?: SKU[];
};

export type SKU = {
    id: string;

    name: string;
    description?: string | null;

    projectId: string;
    productId: string;

    code: string;
    barcode?: string | null;

    autoUpdate: boolean;
    buyingPrice: number;
    sellingPrice: number;
    dealerPrice?: number | null;
    minSellingPrice?: number | null;

    manageStock: boolean;
    minStockLevel: number;
    stockTrackingMethod?: StockTrackingMethod;
    valuationMethod?: ProductValuationMethod;

    hasBatches: boolean;
    hasInstances: boolean;

    isActive: boolean;
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;

    journalEntryId?: string | null;

    product?: Product;
    journalEntry?: JournalEntry | null;
};

export type SKUBatch = {
    id: string;

    skuId: string;
    locationId: string;

    batchNumber: string;
    manufactureDate?: string | null;
    expiryDate?: string | null;
    description?: string | null;

    originalQuantity: number;
    remainingQuantity: number;
    unitCost: number;

    version: number;

    createdAt: string;
    updatedAt: string;

    sku?: SKU;
    location?: Location;
};

export type SKUInstance = {
    id: string;

    locationId: string;
    skuId: string;
    batchId?: string | null;
    serialNumber?: string | null;
    description?: string | null;

    originalQuantity: number;
    remainingQuantity: number;
    unitCost: number;

    version: number;

    createdAt: string;
    updatedAt: string;

    sku?: SKU;
    batch?: SKUBatch | null;
    location?: Location;
};

export type SKUInstanceHistoryKind =
    | "PURCHASE"
    | "SALE"
    | "TRANSFER"
    | "ADJUSTMENT_INCREASE"
    | "ADJUSTMENT_DECREASE"
    | "RETURN"
    | "VENDOR_RETURN";

export type SKUInstanceHistoryEntry = {
    kind: SKUInstanceHistoryKind;
    date: string;
    reference?: string | null;
    status?: string | null;
    quantity: number;
    rate?: number | null;
    orderQuantity?: number | null;
    remarks?: string | null;
    contact?: { id: string; name?: string | null } | null;
    locationId?: string | null;
    locationName?: string | null;
    fromLocationId?: string | null;
    fromLocationName?: string | null;
    toLocationId?: string | null;
    toLocationName?: string | null;
};

export type SKUInstanceDetail = SKUInstance & {
    relatedInstanceIds: string[];
    history: SKUInstanceHistoryEntry[];
};

export type InstanceLedgerEvent = {
    reference: string | null;
    date: string | null;
    rate: number;
};

export type InstanceLedgerEntry = {
    skuId: string;
    sku?: { id: string; name: string; code: string } | null;
    serialNumber: string;
    instanceId: string;
    inInventory: boolean;
    lastPurchase?: InstanceLedgerEvent | null;
    lastSale?: InstanceLedgerEvent | null;
};

export type SKUOpeningRecord = {
    id: string;

    projectId: string;
    skuId: string;
    locationId: string;

    batchId?: string | null;
    instanceId?: string | null;

    quantity: number;
    unitCost: number;
    description?: string | null;

    createdAt: string;

    batch?: SKUBatch | null;
    instance?: SKUInstance | null;
    sku?: SKU;
    location?: Location;
};

export type Location = {
    id: string;
    projectId: string;

    name: string;
    description?: string | null;
    code: string;

    inventoryAccountId: string;
    isDefault: boolean;

    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;

    inventoryAccount?: Account | null;
};

export type StockAdjustmentType = "INCREASE" | "DECREASE";

export type StockAdjustment = {
    id: string;
    projectId: string;

    name: string;
    description?: string | null;

    locationId: string;
    journalEntryId?: string | null;

    reason?: string | null;
    status: DocumentStatus;

    createdAt: string;
    postedAt?: string | null;

    lines?: StockAdjustmentLine[];
    location?: Location;
    journalEntry?: JournalEntry | null;
};

export type StockAdjustmentLine = {
    id: string;
    adjustmentId: string;
    skuId: string;
    batchId?: string | null;
    instanceId?: string | null;

    adjustmentType: StockAdjustmentType;
    quantity: number;
    rate: number;

    createdAt: string;

    batch?: SKUBatch | null;
    instance?: SKUInstance | null;
    sku?: SKU;
};

export type StockTransfer = {
    id: string;
    projectId: string;

    fromLocationId: string;
    toLocationId: string;

    journalEntryId?: string | null;

    name: string;
    description?: string | null;
    reason?: string | null;

    status: DocumentStatus;

    createdAt: string;
    postedAt?: string | null;

    lines?: StockTransferLine[];
    fromLocation?: Location;
    toLocation?: Location;
    journalEntry?: JournalEntry | null;
};

export type StockTransferLine = {
    id: string;
    movementId: string;

    skuId: string;
    batchId?: string | null;
    instanceId?: string | null;

    quantity: number;
    unitCost: number;

    createdAt: string;

    batch?: SKUBatch | null;
    instance?: SKUInstance | null;
    sku?: SKU;
};

export type StockLedgerEntryType = "IN" | "OUT";

export type StockLedgerReferenceType = "SALE" | "PURCHASE" | "TRANSFER" | "ADJUSTMENT" | "RETURN" | "WRITE_OFF" | "OPENING" | "PRODUCTION_WORK_ORDER";

export type StockLedger = {
    id: string;
    projectId: string;
    skuId: string;
    locationId: string;

    entryType: StockLedgerEntryType;
    referenceType: StockLedgerReferenceType;
    referenceId: string;
    referenceName: string;

    quantity: number;
    rate: number;

    batchId?: string | null;
    instanceId?: string | null;

    stockAfter: number;
    unitCostAfter: number;

    createdById?: string | null;
    createdAt: string;

    batch?: SKUBatch | null;
    instance?: SKUInstance | null;
    sku?: SKU;
    location?: Location;
    createdBy?: User | null;
};

export type StockFifoLayer = {
    id: string;
    projectId: string;
    skuId: string;
    locationId: string;

    sourceType?: string | null;
    sourceId?: string | null;

    originalQty: number;
    remainingQty: number;

    originalUnitCost: number;
    adjustedUnitCost: number;

    createdAt: string;
};

export type StockBalance = {
    id: string;
    projectId: string;
    skuId: string;
    locationId: string;

    quantity: number;
    unitCost: number;

    version: number;

    updatedAt: string;

    sku?: SKU;
    location?: Location;
};
