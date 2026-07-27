import { z } from "zod";
import type { APIResponse, PaginationResponse } from "@/types/utils";
import type { StockAdjustment } from "@/types/inventory";
import { apiClient } from "@/utils/api";

const uuidSchema = z.string().uuid("Invalid ID format");

export const createAdjustmentSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    body: z
        .object({
            locationId: uuidSchema,
            reference: z.string().max(255, "Reference too long").optional(),
            note: z.string().max(1000, "Note too long").optional(),
            date: z.coerce.date().default(() => new Date()),
            items: z
                .array(
                    z.object({
                        skuId: uuidSchema,
                        quantity: z
                            .number()
                            .int("Quantity must be a whole number")
                            .positive("Quantity must be greater than zero"),
                        costPrice: z
                            .number()
                            .nonnegative("Cost price cannot be negative")
                            .optional(),
                        type: z.enum(["INCREASE", "DECREASE"]),

                        batchId: z.string().optional(),
                        batchNumber: z.string().max(255, "Batch number too long").optional(),
                        expiryDate: z.date().optional(),

                        instanceId: z.string().optional(),
                        serialNumber: z.string().max(255, "Serial number too long").optional(),
                    }),
                )
                .min(1, "At least one item is required"),
        })
        .strict(),
});

export const getAllAdjustmentsSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    query: z
        .object({
            page: z.coerce.number().int().min(1).default(1),
            limit: z.coerce.number().int().min(1).max(100).default(20),
            locationId: uuidSchema.optional(),
            search: z.string().trim().min(1).max(255).optional(),
        })
        .strict(),
});

export const getAdjustmentByIdSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        adjustmentId: uuidSchema,
    }),
});

export type CreateAdjustmentInput = z.infer<typeof createAdjustmentSchema>["body"];
export type GetAllAdjustmentsInput = z.infer<typeof getAllAdjustmentsSchema>["query"];
export type GetAdjustmentByIdInput = z.infer<typeof getAdjustmentByIdSchema>["params"];

const adjustmentsBase = (projectId: string) => `/projects/${projectId}/inventory/adjustments`;

export async function getAdjustments(
    projectId: string,
    query: GetAllAdjustmentsInput,
): Promise<PaginationResponse<StockAdjustment>> {
    const response = await apiClient.get<PaginationResponse<StockAdjustment>>(
        adjustmentsBase(projectId),
        {
            params: query,
        },
    );
    return response.data;
}

export async function getAdjustmentById(
    projectId: string,
    adjustmentId: string,
): Promise<StockAdjustment> {
    const response = await apiClient.get<APIResponse<StockAdjustment>>(
        `${adjustmentsBase(projectId)}/${adjustmentId}`,
    );
    return response.data.data;
}

export async function createAdjustment(
    projectId: string,
    payload: CreateAdjustmentInput,
): Promise<StockAdjustment> {
    const response = await apiClient.post<APIResponse<StockAdjustment>>(
        adjustmentsBase(projectId),
        payload,
    );
    return response.data.data;
}
