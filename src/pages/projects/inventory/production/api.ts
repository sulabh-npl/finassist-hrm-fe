import z from "zod";

import { apiClient } from "@/utils/api";
import type { ProductionWorkOrder } from "@/types/production";

export const createProductionWorkOrderSchema = z.object({
    params: z.object({
        projectId: z.string().optional() // Made optional if you allow non-project WOs
    }),
    body: z.object({
        locationId: z.string(),
        bomId: z.string().optional(),
        dateStarted: z.coerce.date().optional().default(new Date()),
        dateClosed: z.coerce.date().optional().nullable().default(null),
        status: z.enum(["DRAFT", "IN_PROGRESS"]),
        description: z.string().optional().default(""),
        notes: z.string().optional().default(""),

        planLines: z.array(z.object({
            skuId: z.string(),
            qty: z.number().gt(0),
            description: z.string().optional(),
            rate: z.number().gt(0),
            direction: z.enum(["CONSUME", "PRODUCE"]),
        })).min(1, "At least one plan line is required")
    })
})

export const getAllProductionWorkOrdersSchema = z.object({
    params: z.object({
        projectId: z.string().optional()
    }),
    query: z.object({
        page: z.coerce.number().optional().default(1),
        limit: z.coerce.number().optional().default(10),
        locationId: z.string().optional(),
        status: z.enum(["DRAFT", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional()
    })
})

export const getProductionWorkOrderSchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        woId: z.string()
    })
})

export const updateProductionWorkOrderSchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        woId: z.string()
    }),
    body: z.object({
        locationId: z.string().optional(),
        bomId: z.string().optional(),
        dateStarted: z.coerce.date().optional(),
        dateClosed: z.coerce.date().optional().nullable(),
        status: z.enum(["DRAFT", "IN_PROGRESS"]).optional(),
        description: z.string().optional(),
        notes: z.string().optional(),

        planLines: z.array(z.object({
            id: z.string().optional(), // ADDED: Required to differentiate updates vs new lines
            skuId: z.string(),
            description: z.string().optional(),
            qty: z.number().gt(0),
            rate: z.number().gt(0),
            direction: z.enum(["CONSUME", "PRODUCE"]),
        })).optional()
    })
})

export const closeProductionWorkOrderSchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        woId: z.string()
    })
})

export const createProductionConsumptionEntrySchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        woId: z.string()
    }),
    body: z.object({
        date: z.coerce.date(),
        description: z.string().optional().default(""),
        notes: z.string().optional().default(""),

        consumptionLines: z.array(z.object({
            skuId: z.string(),
            qty: z.number().gt(0),


            batchId: z.string().optional(),
            instanceId: z.string().optional(),
        })).min(1, "At least one item must be consumed")
    })
})

export const createProductionProductionEntrySchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        woId: z.string()
    }),
    body: z.object({
        date: z.coerce.date(),
        description: z.string().optional().default(""),
        notes: z.string().optional().default(""),

        productionLines: z.array(z.object({
            skuId: z.string(),
            qty: z.number().gt(0),
            wipAllocationPercent: z.number().min(0).max(100).optional(), // ADDED: For unplanned by-products

            batchNumber: z.string().optional(),
            expirationDate: z.coerce.date().optional(),
            serialNumber: z.string().optional(),
        })).min(1, "At least one item must be produced")
    })
})

export const addQuickPaymentInWorkOrderSchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        woId: z.string()
    }),
    body: z.object({
        date: z.coerce.date().default(new Date()), // ADDED: Required for accounting JE
        amount: z.number().gt(0),
        cashAccountId: z.string(),
        description: z.string().optional().default(""),
    })
})

export const addExpenseInWorkOrderSchema = z.object({
    params: z.object({
        projectId: z.string().optional(),
        woId: z.string()
    }),
    body: z.object({
        contactId: z.string(),
        createdAt: z.coerce.date().optional().default(new Date()),
        dueDate: z.coerce.date().optional().default(new Date()),
        description: z.string().optional().default(""),

        accountLines: z.array(z.object({
            baseAmount: z.number().gt(0),
           
            accountId: z.string(),
            description: z.string().optional().default(""),
        })).min(1),
        attachments: z.array(z.string()).optional().default([]),
    })
})

export type CreateProductionWorkOrderInput = z.infer<typeof createProductionWorkOrderSchema>["body"]
export type UpdateProductionWorkOrderInput = z.infer<typeof updateProductionWorkOrderSchema>["body"]
export type CreateProductionConsumptionEntryInput = z.infer<typeof createProductionConsumptionEntrySchema>["body"]
export type CreateProductionProductionEntryInput = z.infer<typeof createProductionProductionEntrySchema>["body"]
export type AddQuickPaymentInWorkOrderInput = z.infer<typeof addQuickPaymentInWorkOrderSchema>["body"]
export type AddExpenseInWorkOrderInput = z.infer<typeof addExpenseInWorkOrderSchema>["body"]

export type GetAllProductionWorkOrdersInput = z.infer<typeof getAllProductionWorkOrdersSchema>["query"]
export type GetProductionWorkOrderInput = z.infer<typeof getProductionWorkOrderSchema>["params"]


import type { APIResponse, PaginationResponse } from "@/types/utils";

export const getProductionWorkOrders = async (
    projectId: string,
    params?: GetAllProductionWorkOrdersInput
) => {
    const response = await apiClient.get<PaginationResponse<ProductionWorkOrder>>(`/projects/${projectId}/inventory/production`, { params })
    return response.data;
}



export const createProductionWorkOrder = async (
    projectId: string,
    body: CreateProductionWorkOrderInput
): Promise<ProductionWorkOrder> => {
    const response = await apiClient.post<APIResponse<ProductionWorkOrder>>(`/projects/${projectId}/inventory/production`, body)
    return response.data.data;
}


export const updateProductionWorkOrder = async (
    projectId: string,
    woId: string,
    body: UpdateProductionWorkOrderInput
): Promise<ProductionWorkOrder> => {
    const res = await apiClient.patch<APIResponse<ProductionWorkOrder>>(`/projects/${projectId}/inventory/production/${woId}`, body)
    return res.data.data;
}


export const getProductionWorkOrder = async (
    projectId: string,
    woId: string
): Promise<ProductionWorkOrder> => {
    const response = await apiClient.get<APIResponse<ProductionWorkOrder>>(`/projects/${projectId}/inventory/production/${woId}`)
    return response.data.data;
}



export const cancelProductionWorkOrder = async (
    projectId: string,
    woId: string
): Promise<ProductionWorkOrder> => {
    const res = await apiClient.post<APIResponse<ProductionWorkOrder>>(`/projects/${projectId}/inventory/production/${woId}/cancel`)
    return res.data.data;
}



export const addQuickPaymentInWorkOrder = async (
    projectId: string,
    woId: string,
    body: AddQuickPaymentInWorkOrderInput
) => {
    return await apiClient.post<APIResponse<ProductionWorkOrder>>(`/projects/${projectId}/inventory/production/${woId}/quick-payment`, body).then(r => r.data.data)
}




export const addExpenseInWorkOrder = async (
    projectId: string,
    woId: string,
    body: AddExpenseInWorkOrderInput
) => {
    return await apiClient.post<APIResponse<ProductionWorkOrder>>(`/projects/${projectId}/inventory/production/${woId}/expense`, body).then(r => r.data.data)
}

// // POST /api/v1/projects/:projectId/inventory/production/:woId/consumption
// router.post(
//     "/:woId/consumption",
//     validate(createProductionConsumptionEntry),
//     asyncHandler(ProductionController.createProductionConsumptionEntry)
// );

export const createProductionConsumptionEntry = async (
    projectId: string,
    woId: string,
    body: CreateProductionConsumptionEntryInput
) => {
    return await apiClient.post<APIResponse<ProductionWorkOrder>>(`/projects/${projectId}/inventory/production/${woId}/consumption`, body).then(r => r.data.data)
}

// // POST /api/v1/projects/:projectId/inventory/production/:woId/production
// router.post(
//     "/:woId/production",
//     validate(createProductionProductionEntry),
//     asyncHandler(ProductionController.createProductionProductionEntry)
// );

export const createProductionProductionEntry = async (
    projectId: string,
    woId: string,
    body: CreateProductionProductionEntryInput
) => {
    return await apiClient.post<APIResponse<ProductionWorkOrder>>(`/projects/${projectId}/inventory/production/${woId}/production`, body).then(r => r.data.data)
}

// // POST /api/v1/projects/:projectId/inventory/production/:woId/close
// router.post(
//     "/:woId/close",
//     validate(closeProductionWorkOrder),
//     asyncHandler(ProductionController.closeProductionWorkOrder)
// );

export const closeProductionWorkOrder = async (
    projectId: string,
    woId: string,
): Promise<void> => {
    await apiClient.post(`/projects/${projectId}/inventory/production/${woId}/close`)
}
