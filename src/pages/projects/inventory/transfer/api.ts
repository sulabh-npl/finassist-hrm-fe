import { z } from "zod";
import type { APIResponse, PaginationResponse } from "@/types/utils";
import type { StockLedger, StockLedgerEntryType, StockTransfer } from "@/types/inventory";
import { apiClient } from "@/utils/api";

const uuidSchema = z.string().uuid("Invalid ID format");

export const createTransferSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    body: z
        .object({
            fromLocationId: uuidSchema,
            toLocationId: uuidSchema,
            reference: z.string().max(255, "Reference too long").optional(),
            note: z.string().max(1000, "Note too long").optional(),
            date: z.coerce.date().default(() => new Date()),
            items: z
                .array(
                    z.object({
                        skuId: uuidSchema,
                        quantity: z.number().positive("Quantity must be greater than zero"),

                        batchId: z.string().optional(),
                        instanceId: z.string().optional(),
                    }),
                )
                .min(1, "At least one item is required"),
        })
        .strict(),
});

export const getAllTransfersSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    query: z
        .object({
            page: z.coerce.number().int().min(1).default(1),
            limit: z.coerce.number().int().min(1).max(100).default(20),
            fromLocationId: uuidSchema.optional(),
            toLocationId: uuidSchema.optional(),
            search: z.string().trim().min(1).max(255).optional(),
        })
        .strict(),
});

export const getTransferByIdSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        transferId: uuidSchema,
    }),
});

export type CreateTransferInput = z.infer<typeof createTransferSchema>["body"];
export type GetAllTransfersInput = z.infer<typeof getAllTransfersSchema>["query"];
export type GetTransferByIdInput = z.infer<typeof getTransferByIdSchema>["params"];

const transfersBase = (projectId: string) => `/projects/${projectId}/inventory/transfers`;

export async function getTransfers(
    projectId: string,
    query: GetAllTransfersInput,
): Promise<PaginationResponse<StockTransfer>> {
    const response = await apiClient.get<PaginationResponse<StockTransfer>>(
        transfersBase(projectId),
        {
            params: query,
        },
    );
    return response.data;
}

export async function getTransferById(
    projectId: string,
    transferId: string,
): Promise<StockTransfer> {
    const response = await apiClient.get<APIResponse<StockTransfer>>(
        `${transfersBase(projectId)}/${transferId}`,
    );
    return response.data.data;
}

export async function createTransfer(
    projectId: string,
    payload: CreateTransferInput,
): Promise<StockTransfer> {
    const response = await apiClient.post<APIResponse<StockTransfer>>(
        transfersBase(projectId),
        payload,
    );
    return response.data.data;
}

export interface GetStockLedgerEntriesInput {
    locationId?: string;
    skuId?: string;
    type?: StockLedgerEntryType;
    startDate?: string;
    contactId?: string;
    endDate?: string;
    page?: number;
    limit?: number;
    includeProductDetails?: boolean;
    includeLocationDetails?: boolean;
}

export async function getStockLedgerEntries(
    projectId: string,
    query: GetStockLedgerEntriesInput,
): Promise<PaginationResponse<StockLedger>> {
    const response = await apiClient.get<PaginationResponse<StockLedger>>(
        `/projects/${projectId}/inventory/locations/log`,
        {
            params: query,
        },
    );
    return response.data;
}
