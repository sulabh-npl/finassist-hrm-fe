
import type { Location, SKU, SKUBatch, SKUInstance } from "./inventory";

export type ProductionWorkOrderStatus = "DRAFT" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type ProductionTransactionDirection = "CONSUME" | "PRODUCE";



export interface ProductionWorkOrder {
    id: string;
    name: string;

    projectId: string;

    locationId: string;
    location?: Location;

    dateStarted: string;
    dateClosed?: string;
    status: ProductionWorkOrderStatus;
    description?: string;
    notes?: string;

    bomId?: string | null;

    createdAt: string;
    updatedAt: string;

    planLines?: ProductionWoPlan[];
    transactions?: ProductionTransaction[];
}


export interface ProductionWoPlan {
    id: string;

    woId: string;
    workOrder?: ProductionWorkOrder;

    direction: ProductionTransactionDirection;

    skuId: string;
    sku?: SKU;

    description?: string | null;

    rate: number;
    quantity: number;

    createdAt: string;
    updatedAt: string;

}

// batchNumber: z.string().optional(),
//                 expirationDate: z.coerce.date().optional(),
//                 batchId: z.string().optional(),

//                 instanceId: z.string().optional(),
//                 serialNumber: z.string().optional(),

export interface ProductionTransaction {
    id: string;

    woId: string;
    workOrder?: ProductionWorkOrder;

    direction: ProductionTransactionDirection;

    skuId: string;
    sku?: SKU;

    qty: number;
    unitCost: number;

    batchId?: string;
    batchNumber?: string;

    instanceId?: string;
    serialNumber?: string;
    expirationDate?: string;

    step?: string;
    description?: string;

    createdAt: string;
    updatedAt: string;

    batch?: SKUBatch;
    instance?: SKUInstance;

}


export interface BOM {
    id: string;
    name: string;

    projectId: string;

    description?: string;
    notes?: string;

    createdAt: string;
    updatedAt: string;

    planLines?: BOMPlanLine[];
    productionWorkOrders?: ProductionWorkOrder[];
}


export interface BOMPlanLine {
    id: string;

    bomId: string;
    bom?: BOM;

    direction: ProductionTransactionDirection;

    skuId: string;
    sku?: SKU;

    description?: string | null;

    rate: number;
    quantity: number;

    createdAt: string;
    updatedAt: string;

}