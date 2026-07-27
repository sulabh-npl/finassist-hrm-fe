import z from "zod";

export const createBOMSchema = z.object({
    params: z.object({
        projectId: z.string().optional()
    }),
    body: z.object({
        name: z.string(),
        description: z.string().optional().default(""),
        notes: z.string().optional().default(""),

        planLines: z.array(z.object({
            skuId: z.string(),
            quantity: z.number().gt(0),
            description: z.string().optional().default(""),
            rate: z.number().gt(0),
            direction: z.enum(["CONSUME", "PRODUCE"]),
        })).min(1, "At least one plan line is required")
    })
});

export const updateBOMSchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        bomId: z.string()
    }),
    body: z.object({
        name: z.string().optional(),
        description: z.string().optional(),
        notes: z.string().optional(),

        planLines: z.array(z.object({
            id: z.string().optional(),
            skuId: z.string(),
            quantity: z.number().gt(0),
            description: z.string().optional(),
            rate: z.number().gt(0),
            direction: z.enum(["CONSUME", "PRODUCE"]),
        })).optional()
    })
});

export const getAllBOMsSchema = z.object({
    params: z.object({
        projectId: z.string().optional()
    }),
    query: z.object({
        page: z.coerce.number().optional().default(1),
        limit: z.coerce.number().optional().default(10),
        search: z.string().optional()
    })
});

export const getBOMSchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        bomId: z.string()
    })
});

export const deleteBOMSchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        bomId: z.string()
    })
});

export type CreateBOMInput = z.infer<typeof createBOMSchema>["body"];
export type UpdateBOMInput = z.infer<typeof updateBOMSchema>["body"];
export type GetAllBOMsInput = z.infer<typeof getAllBOMsSchema>["query"];
export type GetBOMInput = z.infer<typeof getBOMSchema>["params"];
export type DeleteBOMInput = z.infer<typeof deleteBOMSchema>["params"];

import { apiClient } from "@/utils/api";
import type { APIResponse, PaginationResponse } from "@/types/utils";
import type { BOM } from "@/types/production";

const bomBase = (projectId: string) => `/projects/${projectId}/inventory/bom`;

export async function getAllBOMs(
    projectId: string,
    query?: GetAllBOMsInput
): Promise<PaginationResponse<BOM>> {
    const response = await apiClient.get<PaginationResponse<BOM>>(bomBase(projectId), {
        params: query,
    });
    return response.data;
}

export async function createBOM(
    projectId: string,
    payload: CreateBOMInput
): Promise<BOM> {
    const response = await apiClient.post<APIResponse<BOM>>(bomBase(projectId), payload);
    return response.data.data;
}

export async function getBOM(
    projectId: string,
    bomId: string
): Promise<BOM> {
    const response = await apiClient.get<APIResponse<BOM>>(`${bomBase(projectId)}/${bomId}`);
    return response.data.data;
}

export async function updateBOM(
    projectId: string,
    bomId: string,
    payload: UpdateBOMInput
): Promise<BOM> {
    const response = await apiClient.put<APIResponse<BOM>>(`${bomBase(projectId)}/${bomId}`, payload);
    return response.data.data;
}

export async function deleteBOM(
    projectId: string,
    bomId: string
): Promise<void> {
    await apiClient.delete(`${bomBase(projectId)}/${bomId}`);
}