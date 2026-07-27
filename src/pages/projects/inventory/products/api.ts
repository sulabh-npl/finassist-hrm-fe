import { z } from "zod";
import type {
    InstanceLedgerEntry,
    Product,
    ProductCategory,
    SKUBatch,
    SKUInstance,
    SKUInstanceDetail,
    StockFifoLayer,
} from "@/types/inventory";
import type { APIResponse, PaginationResponse } from "@/types/utils";
import { fetchAllPages } from "@/utils/export";
import { apiClient } from "@/utils/api";

const uuidSchema = z.string().uuid("Invalid ID format");

const paginationQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

const optionalSearchSchema = z.string().trim().min(1).max(100).optional();

const productTaxRateSchema = z.enum(["NO_TAX", "ZERO_TAX", "STANDARD_TAX"]);
const stockTrackingMethodSchema = z.enum(["LOCATION", "GLOBAL"]);
const productValuationMethodSchema = z.enum(["FIFO", "LIFO", "AVERAGE_COST"]);

export const getProductByIdSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        productId: uuidSchema,
    }),
});

export const listProductsSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    query: paginationQuerySchema
        .extend({
            search: optionalSearchSchema,
            categoryId: uuidSchema.optional(),
            isActive: z.coerce.boolean().optional(),
        })
        .strict(),
});

export const listAllProductsSchema = z.object({
    params: z.object({
        imageUrls: z.array(z.url("Invalid image URL")).optional(),
        projectId: uuidSchema,
    }),
    query: z
        .object({
            search: optionalSearchSchema,
            categoryId: uuidSchema.optional(),
            isActive: z.coerce.boolean().optional(),
        })
        .strict(),
});

export const createProductSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    body: z
        .object({
            name: z.string().min(1, "Product name is required").max(150, "Product name too long"),
            description: z.string().max(1000, "Description too long").optional().nullable(),
            categoryId: uuidSchema.optional().nullable(),
            unitOfMeasureId: uuidSchema.optional().nullable(),
            taxRate: productTaxRateSchema.optional().default("STANDARD_TAX"),
            imageUrls: z.array(z.url("Invalid image URL")).optional().default([]),
            slug: z.string().min(1, "Slug is required").max(150, "Slug too long"),
            hsCode: z.string().max(50, "HS code too long").optional().nullable(),
            isActive: z.boolean().optional().default(true),
            tags: z.array(z.string().trim().min(1).max(50)).default([]),

            skus: z
                .array(
                    z.object({
                        // basics
                        name: z
                            .string()
                            .min(1, "SKU name is required")
                            .max(150, "SKU name too long"),
                        description: z
                            .string()
                            .max(1000, "Description too long")
                            .optional()
                            .nullable(),

                        code: z
                            .string()
                            .min(1, "SKU code is required")
                            .max(100, "SKU code too long"),
                        barcode: z.string().max(100, "SKU barcode too long"),

                        // prices
                        buyingPrice: z.coerce
                            .number()
                            .nonnegative("Buying price cannot be negative"),
                        dealerPrice: z.coerce
                            .number()
                            .nonnegative("Dealer price cannot be negative")
                            .optional()
                            .nullable(),
                        sellingPrice: z.coerce
                            .number()
                            .nonnegative("Selling price cannot be negative"),
                        minSellingPrice: z.coerce
                            .number()
                            .nonnegative("Minimum selling price cannot be negative")
                            .optional()
                            .nullable(),
                        autoUpdate: z.boolean().optional().default(true),

                        // stock
                        manageStock: z.boolean().default(true),
                        minStockLevel: z.coerce
                            .number()
                            .nonnegative("Minimum stock level cannot be negative")
                            .optional()
                            .default(5),
                        stockTrackingMethod: z
                            .enum(stockTrackingMethodSchema.options)
                            .optional()
                            .default("LOCATION"),
                        valuationMethod: z
                            .enum(productValuationMethodSchema.options)
                            .optional()
                            .default("FIFO"),

                        hasBatches: z.boolean().optional().default(false),
                        hasInstances: z.boolean().optional().default(false),
                    }),
                )
                .min(1, "At least one SKU is required"),
        })
        .strict(),
});

export const updateProductSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        productId: uuidSchema,
    }),
    body: z
        .object({
            name: z
                .string()
                .min(1, "Product name is required")
                .max(150, "Product name too long")
                .optional(),
            description: z.string().max(1000, "Description too long").optional().nullable(),
            hsCode: z.string().max(50, "HS code too long").optional().nullable(),
            taxRate: productTaxRateSchema.optional(),
            imageUrls: z.array(z.url("Invalid image URL")).optional(),
            isActive: z.boolean().optional(),
            tags: z.array(z.string().trim().min(1).max(50)).optional(),
        })
        .strict(),
});

export const getCategoryByIdSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        categoryId: uuidSchema,
    }),
});

export const listCategoriesSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    query: paginationQuerySchema
        .extend({
            search: optionalSearchSchema,
        })
        .strict(),
});

export const createCategorySchema = z.object({
    params: z.object({
        projectId: uuidSchema,
    }),
    body: z
        .object({
            name: z.string().min(1, "Category name is required").max(150, "Category name too long"),
            description: z.string().max(1000, "Description too long").optional().nullable(),
            tags: z.array(z.string().trim().min(1).max(50)).default([]),
        })
        .strict(),
});

export const updateCategorySchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        categoryId: uuidSchema,
    }),
    body: z
        .object({
            name: z
                .string()
                .min(1, "Category name is required")
                .max(150, "Category name too long")
                .optional(),
            description: z.string().max(1000, "Description too long").optional().nullable(),
            tags: z.array(z.string().trim().min(1).max(50)).optional(),
        })
        .strict(),
});

export const updateCategoryRatesSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        categoryId: uuidSchema,
    }),
    body: z
        .object({
            lastUpdatedMinSellingPrice: z.coerce
                .number()
                .nonnegative("Minimum selling price cannot be negative")
                .optional(),
            lastUpdatedSellingPrice: z.coerce
                .number()
                .nonnegative("Selling price cannot be negative")
                .optional(),
            lastUpdatedDealerPrice: z.coerce
                .number()
                .nonnegative("Dealer price cannot be negative")
                .optional(),
        })
        .strict(),
});

export const getAllBatchesSchema = z.object({
    params: z.object({
        projectId: z.string("Invalid project ID format"),
    }),
    query: z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        search: z.string().optional(),
        skuId: z.string("Invalid SKU ID format").optional(),
        locationId: z.string("Invalid location ID format").optional(),
        isActive: z.coerce.boolean().optional(),
    }),
});

export const getAllInstancesSchema = z.object({
    params: z.object({
        projectId: z.string("Invalid project ID format"),
    }),
    query: z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        search: z.string().optional(),
        skuId: z.string("Invalid SKU ID format").optional(),
        locationId: z.string("Invalid location ID format").optional(),
        batchId: z.string("Invalid batch ID format").optional(),
        isActive: z.coerce.boolean().optional().default(true),
    }),
});

export const updateBatchSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        batchId: uuidSchema,
    }),
    body: z
        .object({
            batchNumber: z
                .string()
                .min(1, "Batch number is required")
                .max(100, "Batch number too long")
                .optional(),
            manufactureDate: z.coerce.date().optional().nullable(),
            expiryDate: z.coerce.date().optional().nullable(),
        })
        .strict(),
});

export const updateInstanceSchema = z.object({
    params: z.object({
        projectId: uuidSchema,
        instanceId: uuidSchema,
    }),
    body: z
        .object({
            serialNumber: z
                .string()
                .min(1, "Serial number is required")
                .max(100, "Serial number too long")
                .optional()
                .nullable(),
        })
        .strict(),
});

export const getInstanceLedgerSchema = z.object({
    params: z.object({
        projectId: z.string("Invalid project ID format"),
    }),
    query: z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        productId: z.string("Invalid product ID format").optional(),
        skuId: z.string("Invalid SKU ID format").optional(),
        search: z.string().optional(),
    }),
});

export const listAllStockQueuesSchema = z.object({
    params: z.object({
        projectId: z.string("Invalid project ID format"),
    }),
    query: z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        skuId: z.string("Invalid SKU ID format").optional(),
        locationId: z.string("Invalid location ID format").optional(),
        isActive: z.coerce.boolean().optional().default(true),
    }),
});

export type ListProductsInput = z.infer<typeof listProductsSchema>["query"];
export type ListAllProductsInput = z.infer<typeof listAllProductsSchema>["query"];
export type CreateProductInput = z.infer<typeof createProductSchema>["body"];
export type UpdateProductInput = z.infer<typeof updateProductSchema>["body"];

export type ListCategoriesInput = z.infer<typeof listCategoriesSchema>["query"];
export type CreateCategoryInput = z.infer<typeof createCategorySchema>["body"];
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>["body"];
export type UpdateCategoryRatesInput = z.infer<typeof updateCategoryRatesSchema>["body"];
export type ProductTaxRateValue = z.infer<typeof productTaxRateSchema>;

export type GetAllBatchesInput = z.infer<typeof getAllBatchesSchema>["query"];
export type GetAllInstancesInput = z.infer<typeof getAllInstancesSchema>["query"];
export type GetInstanceLedgerInput = z.infer<typeof getInstanceLedgerSchema>["query"];
export type ListAllStockQueuesInput = z.infer<typeof listAllStockQueuesSchema>["query"];

// Date fields accept ISO date strings from form inputs; the backend coerces them.
export type UpdateBatchInput = {
    batchNumber?: string;
    manufactureDate?: string | null;
    expiryDate?: string | null;
    description: string;
};
export type UpdateInstanceInput = {
    serialNumber?: string | null;
    description: string;
};

const productsBase = (projectId: string) => `/projects/${projectId}/inventory/products`;

export async function getProducts(
    projectId: string,
    query: ListProductsInput,
): Promise<PaginationResponse<Product>> {
    const response = await apiClient.get<PaginationResponse<Product>>(productsBase(projectId), {
        params: query,
    });
    return response.data;
}

// export async function getAllProducts(
//     projectId: string,
//     query: ListAllProductsInput,
// ): Promise<Product[]> {
//     const response = await apiClient.get<APIResponse<Product[]>>(`${productsBase(projectId)}/all`, {
//         params: query,
//     });
//     return response.data.data;
// }

export async function createProduct(
    projectId: string,
    payload: CreateProductInput,
): Promise<Product> {
    const response = await apiClient.post<APIResponse<Product>>(productsBase(projectId), payload);
    return response.data.data;
}

export async function getProductById(projectId: string, productId: string): Promise<Product> {
    const response = await apiClient.get<APIResponse<Product>>(
        `${productsBase(projectId)}/${productId}`,
    );
    return response.data.data;
}

export async function updateProduct(
    projectId: string,
    productId: string,
    payload: UpdateProductInput,
): Promise<Product> {
    const response = await apiClient.put<APIResponse<Product>>(
        `${productsBase(projectId)}/${productId}`,
        payload,
    );
    return response.data.data;
}

export async function getCategories(
    projectId: string,
    query: ListCategoriesInput,
): Promise<PaginationResponse<ProductCategory>> {
    const response = await apiClient.get<PaginationResponse<ProductCategory>>(
        `${productsBase(projectId)}/categories`,
        { params: query },
    );
    return response.data;
}

export async function getAllCategories(projectId: string): Promise<ProductCategory[]> {
    return fetchAllPages(
        async (query) => {
            const response = await apiClient.get<PaginationResponse<ProductCategory>>(
                `${productsBase(projectId)}/categories`,
                { params: query },
            );
            return response.data;
        },
        {},
        100,
    );
}

export async function getCategoryById(
    projectId: string,
    categoryId: string,
): Promise<ProductCategory> {
    const response = await apiClient.get<APIResponse<ProductCategory>>(
        `${productsBase(projectId)}/categories/${categoryId}`,
    );
    return response.data.data;
}

export async function createCategory(
    projectId: string,
    payload: CreateCategoryInput,
): Promise<ProductCategory> {
    const response = await apiClient.post<APIResponse<ProductCategory>>(
        `${productsBase(projectId)}/categories`,
        payload,
    );
    return response.data.data;
}

export async function updateCategory(
    projectId: string,
    categoryId: string,
    payload: UpdateCategoryInput,
): Promise<ProductCategory> {
    const response = await apiClient.put<APIResponse<ProductCategory>>(
        `${productsBase(projectId)}/categories/${categoryId}`,
        payload,
    );
    return response.data.data;
}

export async function updateCategoryRates(
    projectId: string,
    categoryId: string,
    payload: UpdateCategoryRatesInput,
): Promise<ProductCategory> {
    const response = await apiClient.post<APIResponse<ProductCategory>>(
        `${productsBase(projectId)}/categories/${categoryId}/rates`,
        payload,
    );
    return response.data.data;
}

export async function getAllBatches(
    projectId: string,
    query: GetAllBatchesInput,
): Promise<PaginationResponse<SKUBatch>> {
    const response = await apiClient.get<PaginationResponse<SKUBatch>>(
        `${productsBase(projectId)}/batches`,
        { params: query },
    );
    return response.data;
}

export async function getAllInstances(
    projectId: string,
    query: GetAllInstancesInput,
): Promise<PaginationResponse<SKUInstance>> {
    const response = await apiClient.get<PaginationResponse<SKUInstance>>(
        `${productsBase(projectId)}/instances`,
        { params: query },
    );
    return response.data;
}

export async function updateBatch(
    projectId: string,
    batchId: string,
    payload: UpdateBatchInput,
): Promise<SKUBatch> {
    const response = await apiClient.patch<APIResponse<SKUBatch>>(
        `${productsBase(projectId)}/batches/${batchId}`,
        payload,
    );
    return response.data.data;
}

export async function updateInstance(
    projectId: string,
    instanceId: string,
    payload: UpdateInstanceInput,
): Promise<SKUInstance> {
    const response = await apiClient.patch<APIResponse<SKUInstance>>(
        `${productsBase(projectId)}/instances/${instanceId}`,
        payload,
    );
    return response.data.data;
}

export async function getInstanceById(
    projectId: string,
    instanceId: string,
): Promise<SKUInstanceDetail> {
    const response = await apiClient.get<APIResponse<SKUInstanceDetail>>(
        `${productsBase(projectId)}/instances/${instanceId}`,
    );
    return response.data.data;
}

export async function getInstanceLedger(
    projectId: string,
    query: GetInstanceLedgerInput,
): Promise<PaginationResponse<InstanceLedgerEntry>> {
    const response = await apiClient.get<PaginationResponse<InstanceLedgerEntry>>(
        `${productsBase(projectId)}/instances/ledger`,
        { params: query },
    );
    return response.data;
}

export async function listAllStockQueues(
    projectId: string,
    query: ListAllStockQueuesInput,
): Promise<PaginationResponse<StockFifoLayer>> {
    const response = await apiClient.get<PaginationResponse<StockFifoLayer>>(
        `${productsBase(projectId)}/stock-queues`,
        { params: query },
    );
    return response.data;
}
