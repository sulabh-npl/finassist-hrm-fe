import { z } from "zod";
import type { UnitOfMeasure, UnitOfMeasureType } from "@/types/inventory";
import type { APIResponse } from "@/types/utils";
import { apiClient } from "@/utils/api";

const uuidSchema = z.union([z.uuid(), z.cuid()], {
    error: "Invalid ID format (must be UUID or CUID)",
});

const unitTypeSchema = z.enum(["COUNT", "WEIGHT", "VOLUME", "LENGTH", "AREA"]);

export const getUnitByIdSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        unitId: uuidSchema,
    }),
});

export const listUnitsSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    query: z
        .object({
            type: unitTypeSchema.optional(),
        })
        .strict(),
});

export const createUnitSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    body: z
        .object({
            name: z.string().min(1, "Unit name is required").max(150, "Unit name too long"),
            description: z.string().max(1000, "Description too long").optional().nullable(),
            symbol: z.string().min(1, "Unit symbol is required").max(20, "Unit symbol too long"),
            type: unitTypeSchema,
            isBaseUnit: z.boolean().optional().default(false),
            conversionFactor: z
                .number()
                .positive("Conversion factor must be greater than zero")
                .optional()
                .default(1),
        })
        .strict(),
});

export const updateUnitSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        unitId: uuidSchema,
    }),
    body: z
        .object({
            name: z
                .string()
                .min(1, "Unit name is required")
                .max(150, "Unit name too long")
                .optional(),
            description: z.string().max(1000, "Description too long").optional().nullable(),
            symbol: z
                .string()
                .min(1, "Unit symbol is required")
                .max(20, "Unit symbol too long")
                .optional(),
        })
        .strict(),
});

export type ListUnitsInput = z.infer<typeof listUnitsSchema>["query"];
export type CreateUnitInput = z.infer<typeof createUnitSchema>["body"];
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>["body"];
export type UnitOfMeasureTypeValue = UnitOfMeasureType;

const unitsBase = (projectId: string) => `/projects/${projectId}/inventory/units`;

export async function getUnits(
    projectId: string,
    query?: ListUnitsInput,
): Promise<UnitOfMeasure[]> {
    const response = await apiClient.get<APIResponse<UnitOfMeasure[]>>(unitsBase(projectId), {
        params: query,
    });
    return response.data.data;
}

export async function createUnit(
    projectId: string,
    payload: CreateUnitInput,
): Promise<UnitOfMeasure> {
    const response = await apiClient.post<APIResponse<UnitOfMeasure>>(
        unitsBase(projectId),
        payload,
    );
    return response.data.data;
}

export async function getUnitById(projectId: string, unitId: string): Promise<UnitOfMeasure> {
    const response = await apiClient.get<APIResponse<UnitOfMeasure>>(
        `${unitsBase(projectId)}/${unitId}`,
    );
    return response.data.data;
}

export async function updateUnit(
    projectId: string,
    unitId: string,
    payload: UpdateUnitInput,
): Promise<UnitOfMeasure> {
    const response = await apiClient.put<APIResponse<UnitOfMeasure>>(
        `${unitsBase(projectId)}/${unitId}`,
        payload,
    );
    return response.data.data;
}
