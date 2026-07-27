import { z } from "zod";
import type { Location, StockBalance } from "@/types/inventory";
import type { APIResponse } from "@/types/utils";
import { apiClient } from "@/utils/api";

const uuidSchema = z.string().uuid("Invalid ID format");

const optionalSearchSchema = z.string().trim().min(1).max(100).optional();

export const getLocationByIdSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        locationId: uuidSchema,
    }),
});

export const listLocationsSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    query: z
        .object({
            search: optionalSearchSchema,
        })
        .strict(),
});

export const createLocationSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    body: z
        .object({
            name: z.string().min(1, "Location name is required").max(150, "Location name too long"),
            description: z.string().max(1000, "Description too long").optional().nullable(),
        })
        .strict(),
});

export const updateLocationSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        locationId: uuidSchema,
    }),
    body: z
        .object({
            name: z
                .string()
                .min(1, "Location name is required")
                .max(150, "Location name too long")
                .optional(),
            description: z.string().max(1000, "Description too long").optional().nullable(),
        })
        .strict(),
});

export const getProductStockByLocationSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    query: z
        .object({
            locationId: uuidSchema.optional(),
            skuId: uuidSchema.optional(),
        })
        .strict(),
});

export const getOpeningStockSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    query: z.object({
        locationId: uuidSchema.optional(),
        skuId: uuidSchema.optional(),
    }),
});

export const createOpeningStockSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    body: z.object({
        skuId: uuidSchema,
        locationId: uuidSchema,
        quantity: z.coerce.number().int().min(0),
        rate: z.coerce.number().min(0),
        description: z.string().max(1000, "Description too long").optional().nullable(),

        batchNumber: z.string().max(100, "Batch number too long").optional().nullable(),
        expiryDate: z.coerce.date().optional().nullable(),

        serialNumbers: z.array(z.string().max(100, "Serial number too long")).optional(),
    }),
});

export type ListLocationsInput = z.infer<typeof listLocationsSchema>["query"];
export type CreateLocationInput = z.infer<typeof createLocationSchema>["body"];
export type UpdateLocationInput = z.infer<typeof updateLocationSchema>["body"];
export type GetProductStockByLocationInput = z.infer<
    typeof getProductStockByLocationSchema
>["query"];
export type GetOpeningStockInput = z.infer<typeof getOpeningStockSchema>["query"];
export type CreateOpeningStockInput = z.infer<typeof createOpeningStockSchema>["body"];

const locationsBase = (projectId: string) => `/projects/${projectId}/inventory/locations`;

export async function getLocations(
    projectId: string,
    query?: ListLocationsInput,
): Promise<Location[]> {
    const response = await apiClient.get(locationsBase(projectId), {
        params: query,
    });
    return response.data.data;
}

export async function createLocation(
    projectId: string,
    payload: CreateLocationInput,
): Promise<Location> {
    const response = await apiClient.post<APIResponse<Location>>(locationsBase(projectId), payload);
    return response.data.data;
}

export async function getLocationById(projectId: string, locationId: string): Promise<Location> {
    const response = await apiClient.get<APIResponse<Location>>(
        `${locationsBase(projectId)}/${locationId}`,
    );
    return response.data.data;
}

export async function updateLocation(
    projectId: string,
    locationId: string,
    payload: UpdateLocationInput,
): Promise<Location> {
    const response = await apiClient.put<APIResponse<Location>>(
        `${locationsBase(projectId)}/${locationId}`,
        payload,
    );
    return response.data.data;
}

export interface GetProductStockByLocationParams {
    locationId?: string;
    skuId?: string;
    includeProductDetails?: boolean;
    includeLocationDetails?: boolean;
}

export async function getProductStockByLocation(
    projectId: string,
    query: GetProductStockByLocationParams,
): Promise<StockBalance[]> {
    const response = await apiClient.get<APIResponse<StockBalance[]>>(
        `${locationsBase(projectId)}/stock`,
        {
            params: query,
        },
    );
    return response.data.data;
}

export async function getOpeningStock(
    projectId: string,
    query: GetOpeningStockInput,
): Promise<StockBalance[]> {
    const response = await apiClient.get<APIResponse<StockBalance[]>>(
        `${locationsBase(projectId)}/opening-stock`,
        {
            params: query,
        },
    );
    return response.data.data;
}

export async function createOpeningStock(
    projectId: string,
    payload: CreateOpeningStockInput,
): Promise<void> {
    await apiClient.post(`${locationsBase(projectId)}/opening-stock`, payload);
}
