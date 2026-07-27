import { apiClient } from "../../utils/api";
import type { Project, ProjectAccess } from "../../types/project";
import type { DocumentEntry } from "@/types/document";
import type { Contact } from "@/types/contact";
import type { Product, SKUInstance } from "@/types/inventory";
import type { Account, JournalEntry } from "@/types/account";

import z from "zod";

const strictIdSchema = z.string().uuid("Invalid ID format");

const auditActionSchema = z.enum(["CREATE", "UPDATE", "DELETE", "OTHER"]);

const projectEntitySchema = z.enum([
    "GENERAL",
    "PROJECT",
    "CONTACT",
    "INVITE",
    "USER",
    "ROLE",
    "CATEGORY",
    "UNIT",
    "PRODUCT",
    "SKU",
    "LOCATION",
    "STOCK_TRANSFER",
    "STOCK_ADJUSTMENT",
    "SKU_BATCH",
    "SKU_INSTANCE",
    "INVENTORY_OPENING",
    "ORDER",
    "QUOTATION",
    "ORDER_REQUEST",
    "PAYMENT",
    "POS",
    "CREDIT_NOTE",
    "INCOME_EXPENSE",
    "ACCOUNT",
    "JOURNAL_ENTRY",
    "QUICK_PAYMENT",
    "CHEQUE",
    "RECURRING_TRANSACTION",
    "ACCOUNT_OPENING",
]);

export const createProjectSchema = z.object({
    body: z.object({
        name: z.string().min(1, "Project name is required"),
        description: z.string().optional().nullable(),
        contact: z.string().optional().nullable(),
        pan: z.string().optional().nullable(),
        domain: z.string().optional().nullable(),

        logo: z.string().optional().nullable(),

        // Allow Editing and Modules - Only if Non IRD verified version
        allowEditing: z.boolean().optional().default(false),

        // Enable/Disable Modules
        isHRMEnabled: z.boolean().optional().default(false),
        isInventoryEnabled: z.boolean().optional().default(false),
        isSalesEnabled: z.boolean().optional().default(false),
        isPurchaseEnabled: z.boolean().optional().default(false),
        isAccountingEnabled: z.boolean().optional().default(false),
        isHotelEnabled: z.boolean().optional().default(false),
        isKitchenEnabled: z.boolean().optional().default(false),

        inventoryDepreciationRate: z.coerce.number().min(0).optional(),
    }),
});

export const updateProjectSchema = z.object({
    params: z.object({
        projectId: strictIdSchema,
    }),
    body: z.object({
        name: z.string().min(1, "Project name is required").optional(),
        description: z.string().optional().nullable(),
        contact: z.string().optional().nullable(),
        inventoryDepreciationRate: z.coerce.number().min(0).optional().nullable(),
        logo: z.string().optional().nullable(),
        pan: z.string().optional().nullable(),
        domain: z.string().optional().nullable(),

        isHRMEnabled: z.boolean().optional(),
        isInventoryEnabled: z.boolean().optional(),
        isSalesEnabled: z.boolean().optional(),
        isPurchaseEnabled: z.boolean().optional(),
        isAccountingEnabled: z.boolean().optional(),
        isHotelEnabled: z.boolean().optional(),
        isKitchenEnabled: z.boolean().optional(),
        isRestaurantEnabled: z.boolean().optional(),
        invoiceTerms: z.string().optional(),
        quotationTerms: z.string().optional(),
    }),
});

export const getProjectAuditLogsSchema = z.object({
    params: z.object({
        projectId: strictIdSchema,
    }),
    query: z
        .object({
            page: z.coerce.number().int().positive().default(1),
            limit: z.coerce.number().int().positive().max(100).default(20),
            action: auditActionSchema.optional(),
            entity: projectEntitySchema.optional(),
            entityId: z.string().optional(),
            userId: z.string().optional(),

            startDate: z.coerce.date().optional(),
            endDate: z.coerce.date().optional(),
        })
        .strict(),
});

export const getProjectReferencesSchema = z.object({
    params: z.object({
        projectId: strictIdSchema,
    }),
    query: z
        .object({
            type: z.enum([
                "SALE",
                "PURCHASE",
                "JOURNAL_ENTRY",
                "ORDER_PAYMENT",
                "POS",
                "CHEQUE",
                "STOCK_TRANSFER",
                "STOCK_ADJUSTMENT",
                "CREDIT_NOTE",
                "DEBIT_NOTE",
                "INCOME",
                "EXPENSE",
                "QUOTATION",
                "QUICK_PAYMENT",
            ]),
            date: z.coerce.date().optional().default(new Date()),
        })
        .strict(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>["body"];
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>["body"];
export type GetProjectAuditLogsInput = z.infer<typeof getProjectAuditLogsSchema>["query"];
export type GetProjectReferencesInput = z.infer<typeof getProjectReferencesSchema>["query"];

export interface ReportData {
    metadata: {
        projectId: string;
        generatedAt: string;
        startDate: string;
        endDate: string;
    };
    data: {
        totalRevenue: number;
        totalExpenses: number;
        saleOrders: number;
        purchaseOrders: number;
        customerPayments: number;
        supplierPayments: number;
    };
}

export interface StatsData {
    metadata: {
        projectId: string;
        generatedAt: string;
    };
    data: {
        activeProducts: number;
        activeCustomers: number;
        activeSuppliers: number;
        totalInventoryValue: number;
        totalCashBalance: number;
    };
}

export type ProjectReportQuery = {
    startDate: string;
    endDate: string;
};

// API Functions
export const ListProjectsAPI = async (): Promise<ProjectAccess[]> => {
    const response = await apiClient.get("/projects");
    return response.data.data;
};

export const GetProjectByIdAPI = async (id: string): Promise<Project> => {
    const response = await apiClient.get(`/projects/${id}`);
    return response.data.data;
};

export const getMyAccessLevelAPI = async (projectId: string): Promise<ProjectAccess> => {
    const response = await apiClient.get(`/projects/${projectId}/access`);
    return response.data.data;
};

export const CreateProjectAPI = async (payload: CreateProjectInput): Promise<Project> => {
    const response = await apiClient.post("/projects", payload);
    return response.data.data;
};

export const UpdateProjectAPI = async (
    id: string,
    payload: UpdateProjectInput,
): Promise<Project> => {
    const response = await apiClient.put(`/projects/${id}`, payload);
    return response.data.data;
};

export const GetProjectReportAPI = async (
    projectId: string,
    query: ProjectReportQuery,
): Promise<ReportData> => {
    const response = await apiClient.get(`/projects/${projectId}/report`, {
        params: query,
    });
    return response.data.data;
};

export const GetProjectStatsAPI = async (projectId: string): Promise<StatsData> => {
    const response = await apiClient.get(`/projects/${projectId}/reports/stats`);
    return response.data.data;
};

export type ProjectReferenceType = "SALE" | "PURCHASE" | "JOURNAL_ENTRY" | "ORDER_PAYMENT" | "POS" | "CHEQUE" | "STOCK_TRANSFER" | "STOCK_ADJUSTMENT" | "CREDIT_NOTE" | "DEBIT_NOTE" | "INCOME" | "EXPENSE" | "QUOTATION" | "QUICK_PAYMENT";

export const GetProjectReferencesAPI = async (
    projectId: string,
    type?: ProjectReferenceType,
    date?: string,
): Promise<string> => {
    const response = await apiClient.get(`/projects/${projectId}/references`, {
        params: { type, date },
    });
    return response.data.data;
};

export interface SearchProjectResult {
    contacts?: Contact[] | null;
    products?: Product[] | null;
    sales?: DocumentEntry[] | null;
    purchases?: DocumentEntry[] | null;
    accounts?: Account[] | null;
    journalEntries?: JournalEntry[] | null;
    instances?: SKUInstance[] | null;
}

export const SearchProjectAPI = async (
    projectId: string,
    query: string,
): Promise<SearchProjectResult> => {
    const response = await apiClient.get(`/projects/${projectId}/search`, {
        params: { q: query },
    });
    return response.data.data;
};
