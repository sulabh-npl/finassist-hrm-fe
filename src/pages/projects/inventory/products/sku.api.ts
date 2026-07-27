import type { SKU } from "@/types/inventory";
import { apiClient } from "@/utils/api";
import { z } from "zod";


const uuidSchema = z.union([z.uuid(), z.cuid()], {
    error: "Invalid ID format (must be UUID or CUID)",
});

export const listAllSKUsSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    query: z.object({
        productId: uuidSchema.optional(),
        manageStock: z.coerce.boolean().optional(),
    }),
});

export const updateSKUSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        skuId: uuidSchema,
    }),
    body: z
        .object({
            // basics
            name: z.string().min(1, "SKU name is required").max(150, "SKU name too long"),
            description: z.string().max(1000, "Description too long").optional().nullable(),

            // prices
            buyingPrice: z.number().nonnegative("Buying price cannot be negative"),
            dealerPrice: z
                .number()
                .nonnegative("Dealer price cannot be negative")
                .optional()
                .nullable(),
            sellingPrice: z.number().nonnegative("Selling price cannot be negative"),
            minSellingPrice: z
                .number()
                .nonnegative("Minimum selling price cannot be negative")
                .optional()
                .nullable(),
            autoUpdate: z.boolean().optional().default(true),

            // stock
            minStockLevel: z
                .number()
                .nonnegative("Minimum stock level cannot be negative")
                .optional()
                .default(5),

            isActive: z.boolean().optional().default(true),

            manageStock: z.boolean().optional(),
            hasBatches: z.boolean().optional(),
            hasInstances: z.boolean().optional(),
        })
        .strict(),
});

export const getSKUById = async (projectId: string, skuId: string): Promise<SKU> => {
    const res = await apiClient.get(`/projects/${projectId}/inventory/products/skus/${skuId}`);
    return res.data.data;
};

export type ListAllSKUsInput = z.infer<typeof listAllSKUsSchema>["query"];
export type UpdateSKUInput = z.infer<typeof updateSKUSchema>["body"];

export const getAllSKUs = async (projectId: string, query?: ListAllSKUsInput): Promise<SKU[]> => {
    const res = await apiClient.get(`/projects/${projectId}/inventory/products/skus`, {
        params: query,
    });
    return res.data.data;
};

export const updateSKU = async (
    projectId: string,
    skuId: string,
    payload: UpdateSKUInput,
): Promise<SKU> => {
    const res = await apiClient.put(
        `/projects/${projectId}/inventory/products/skus/${skuId}`,
        payload,
    );
    return res.data.data;
};
