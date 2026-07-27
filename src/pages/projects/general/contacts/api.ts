import type { Contact } from "@/types/contact";
import type { PaginationInfo } from "@/types/utils";
import { apiClient } from "@/utils/api";
import { z } from "zod";
import type { ContactIndividual } from "@/types/contact";

const uuidSchema = z.string().uuid("Invalid ID format");

const paginationQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

const optionalSearchSchema = z.string().trim().min(1).max(100).optional();

export const getContactByIdSchema = z.object({
    params: z.object({
        id: uuidSchema,
    }),
});

export const listContactsSchema = z.object({
    query: paginationQuerySchema.extend({
        search: optionalSearchSchema,
        isActive: z.coerce.boolean().optional(),
        isCustomer: z.coerce.boolean().optional(),
        isSupplier: z.coerce.boolean().optional(),
        isStakeholder: z.coerce.boolean().optional(),
    }),
});

export const listAllContactsSchema = z.object({
    query: z.object({
        isActive: z.coerce.boolean().optional(),
        isCustomer: z.coerce.boolean().optional(),
        isSupplier: z.coerce.boolean().optional(),
        isStakeholder: z.coerce.boolean().optional(),
    }),
});

export const createContactSchema = z.object({
    body: z
        .object({
            name: z.string().min(1, "Name is required").max(100, "Name too long"),
            pan: z.string().max(100, "PAN too long").optional().nullable(),
            bio: z.string().max(1000, "Bio too long").optional().nullable(),
            avatarUrl: z.string().optional().nullable(),
            email: z.string().email("Invalid email format").optional().nullable(),
            phone: z.string().max(50, "Phone number too long").optional().nullable(),
            address: z.string().max(255, "Address too long").optional().nullable(),
            attachments: z.array(z.string()).optional().default([]),
            isCustomer: z.boolean().optional().default(true),
            isSupplier: z.boolean().optional().default(false),
            isStakeholder: z.boolean().optional().default(false),
            isActive: z.boolean().optional().default(true),
            isBusiness: z.boolean().optional().default(false),
            creditDays: z.number().int().min(0).optional().default(7),
        })
        .strict(),
});

export const updateContactSchema = z.object({
    params: z.object({
        id: uuidSchema,
    }),
    body: z
        .object({
            name: z.string().min(1, "Name is required").max(100, "Name too long").optional(),
            pan: z.string().max(100, "PAN too long").optional().nullable(),
            bio: z.string().max(1000, "Bio too long").optional().nullable(),
            avatarUrl: z.string().optional().nullable(),
            email: z.string().email("Invalid email format").optional().nullable(),
            phone: z.string().max(50, "Phone number too long").optional().nullable(),
            address: z.string().max(255, "Address too long").optional().nullable(),
            isCustomer: z.boolean().optional().default(true),
            attachments: z.array(z.string()).optional().default([]),
            isSupplier: z.boolean().optional().default(false),
            isStakeholder: z.boolean().optional().default(false),
            isActive: z.boolean().optional().default(true),
            isBusiness: z.boolean().optional().default(false),
            creditDays: z.number().int().min(0).optional().default(7),
        })
        .strict(),
});

export const setContactPasswordSchema = z.object({
    params: z.object({
        id: uuidSchema,
    }),
    body: z.object({
        password: z.string().min(6, "Password must be at least 6 characters long"),
    }),
});

export const createContactIndividualSchema = z.object({
    body: z.object({
        name: z.string().min(1, "Name is required").max(100, "Name too long"),
        phone: z.string().max(50, "Phone number too long").optional().nullable(),
        email: z.string().email("Invalid email format").optional().nullable(),
        bio: z.string().max(1000, "Bio too long").optional().nullable(),
        address: z.string().max(255, "Address too long").optional().nullable(),
    }).strict(),
});

export const updateContactIndividualSchema = z.object({
    body: z.object({
        name: z.string().min(1, "Name is required").max(100, "Name too long").optional(),
        phone: z.string().max(50, "Phone number too long").optional().nullable(),
        email: z.string().email("Invalid email format").optional().nullable(),
        bio: z.string().max(1000, "Bio too long").optional().nullable(),
        address: z.string().max(255, "Address too long").optional().nullable(),
    }),
});

export type ListContactsInput = z.infer<typeof listContactsSchema>["query"];
export type GetContactByIdInput = z.infer<typeof getContactByIdSchema>["params"];
export type CreateContactInput = z.infer<typeof createContactSchema>["body"];
export type UpdateContactInput = z.infer<typeof updateContactSchema>["body"];
export type ListAllContactsInput = z.infer<typeof listAllContactsSchema>["query"];
export type CreateContactIndividualInput = z.infer<typeof createContactIndividualSchema>["body"];
export type UpdateContactIndividualInput = z.infer<typeof updateContactIndividualSchema>["body"];

type ListContactsResponse = {
    success: boolean;
    data: Contact[];
    pagination: PaginationInfo;
};

type SingleContactResponse = {
    success: boolean;
    data: Contact;
};

export async function getContacts(
    projectId: string,
    query: ListContactsInput,
): Promise<ListContactsResponse> {
    const response = await apiClient.get(`/projects/${projectId}/contacts`, { params: query });
    return response.data;
}

export async function getAllContacts(
    projectId: string,
    query?: ListAllContactsInput,
): Promise<Contact[]> {
    const res = await apiClient.get(`/projects/${projectId}/contacts/all`, { params: query });
    return res.data.data;
}

export async function getContactById(projectId: string, id: string): Promise<Contact> {
    const response = await apiClient.get<SingleContactResponse>(
        `/projects/${projectId}/contacts/${id}`,
    );
    return response.data.data;
}

export async function createContact(
    projectId: string,
    payload: CreateContactInput,
): Promise<Contact> {
    const response = await apiClient.post<SingleContactResponse>(
        `/projects/${projectId}/contacts`,
        payload,
    );
    return response.data.data;
}

export async function updateContact(
    projectId: string,
    id: string,
    payload: UpdateContactInput,
): Promise<Contact> {
    const response = await apiClient.put<SingleContactResponse>(
        `/projects/${projectId}/contacts/${id}`,
        payload,
    );
    return response.data.data;
}

export async function setContactPassword(
    projectId: string,
    id: string,
    password: string,
): Promise<void> {
    await apiClient.put(`/projects/${projectId}/contacts/${id}/password`, { password });
}

export async function listContactIndividuals(
    projectId: string,
    contactId: string,
): Promise<ContactIndividual[]> {
    const response = await apiClient.get<{ success: boolean; data: ContactIndividual[] }>(
        `/projects/${projectId}/contacts/${contactId}/individuals`
    );
    return response.data.data;
}

export async function createContactIndividual(
    projectId: string,
    contactId: string,
    payload: CreateContactIndividualInput,
): Promise<ContactIndividual> {
    const response = await apiClient.post<{ success: boolean; data: ContactIndividual }>(
        `/projects/${projectId}/contacts/${contactId}/individuals`,
        payload
    );
    return response.data.data;
}

export async function updateContactIndividual(
    projectId: string,
    contactId: string,
    individualId: string,
    payload: UpdateContactIndividualInput,
): Promise<ContactIndividual> {
    const response = await apiClient.put<{ success: boolean; data: ContactIndividual }>(
        `/projects/${projectId}/contacts/${contactId}/individuals/${individualId}`,
        payload
    );
    return response.data.data;
}

export async function deleteContactIndividual(
    projectId: string,
    contactId: string,
    individualId: string,
): Promise<void> {
    await apiClient.delete(`/projects/${projectId}/contacts/${contactId}/individuals/${individualId}`);
}
