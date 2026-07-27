import { z } from "zod";
import type { APIResponse, PaginationResponse } from "@/types/utils";
import { apiClient } from "@/utils/api";
import type { RecurringTransaction } from "@/types/recurring";

export const dateWithCurrentTime = z.coerce.date().transform((d) => {
    const now = new Date();
    d.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
    return d;
});

export const getAllRecurringTransactionSchema = z.object({
    params: z.object({
        projectId: z.string(),
    }),
    query: z.object({
        page: z.coerce.number().optional().default(1),
        limit: z.coerce.number().max(100).optional().default(10),
        search: z.string().optional(),
        type: z.enum(["INCOME", "EXPENSE"]).optional(),
        contactId: z.string().optional(),
        locationId: z.string().optional(),
        isActive: z.enum(["true", "false"]).optional().transform((val) => val === "true" ? true : val === "false" ? false : undefined),
    }),
});

export const getRecurringTransactionByIdSchema = z.object({
    params: z.object({
        projectId: z.string(),
        recurringTransactionId: z.string(),
    }),
});

export const createRecurringTransactionSchema = z.object({
    params: z.object({
        projectId: z.string(),
    }),
    body: z.object({
        description: z.string().optional(),
        type: z.enum(["INCOME", "EXPENSE"]),
        contactId: z.string(),
        locationId: z.string(),
        nextDueDate: dateWithCurrentTime,
        interval: z.enum(["DAILY", "WEEKLY", "MONTHLY"]),
        isActive: z.boolean().optional().default(true),

        lines: z.array(
            z.object({
                amount: z.coerce.number(),
                accountId: z.string(),
                description: z.string().optional(),
                taxRate: z.enum(["NO_TAX", "ZERO_TAX", "STANDARD_TAX"]).optional().default("NO_TAX"),
                taxAmount: z.coerce.number().optional().default(0),
            })
        ).min(1, "At least one line item is required"),
    }),
});

export const updateRecurringTransactionSchema = z.object({
    params: z.object({
        projectId: z.string(),
        recurringTransactionId: z.string(),
    }),
    body: z.object({
        description: z.string().optional(),
        contactId: z.string().optional(),
        locationId: z.string().optional(),
        nextDueDate: dateWithCurrentTime.optional(),
        interval: z.enum(["DAILY", "WEEKLY", "MONTHLY"]).optional(),
        isActive: z.boolean().optional(),

        lines: z.array(
            z.object({
                amount: z.coerce.number(),
                accountId: z.string(),
                description: z.string().optional().default(""),
                taxRate: z.enum(["NO_TAX", "ZERO_TAX", "STANDARD_TAX"]).optional().default("NO_TAX"),
                taxAmount: z.coerce.number().optional().default(0),
            })
        ).optional(),
    }),
});

export type GetAllRecurringTransactionInput = z.infer<typeof getAllRecurringTransactionSchema>["query"];
export type GetRecurringTransactionByIdInput = z.infer<typeof getRecurringTransactionByIdSchema>["params"];
export type CreateRecurringTransactionInput = z.infer<typeof createRecurringTransactionSchema>["body"];
export type UpdateRecurringTransactionInput = z.infer<typeof updateRecurringTransactionSchema>["body"];

const recurringBase = (projectId: string) => `/projects/${projectId}/recurring`;

export async function getAllRecurringTransactions(
    projectId: string,
    query: GetAllRecurringTransactionInput,
): Promise<PaginationResponse<RecurringTransaction>> {
    const response = await apiClient.get<PaginationResponse<RecurringTransaction>>(
        recurringBase(projectId),
        { params: query }
    );
    return response.data;
}

export async function getRecurringTransactionById(
    projectId: string,
    recurringTransactionId: string,
): Promise<RecurringTransaction> {
    const response = await apiClient.get<APIResponse<RecurringTransaction>>(
        `${recurringBase(projectId)}/${recurringTransactionId}`
    );
    return response.data.data;
}

export async function createRecurringTransaction(
    projectId: string,
    payload: CreateRecurringTransactionInput,
): Promise<RecurringTransaction> {
    const response = await apiClient.post<APIResponse<RecurringTransaction>>(
        recurringBase(projectId),
        payload
    );
    return response.data.data;
}

export async function updateRecurringTransaction(
    projectId: string,
    recurringTransactionId: string,
    payload: UpdateRecurringTransactionInput,
): Promise<RecurringTransaction> {
    const response = await apiClient.put<APIResponse<RecurringTransaction>>(
        `${recurringBase(projectId)}/${recurringTransactionId}`,
        payload
    );
    return response.data.data;
}
