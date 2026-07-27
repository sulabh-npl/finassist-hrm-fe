
export type Contact = {
    id: string;
    projectId: string;
    name: string;
    code: string;

    pan?: string | null;
    bio?: string | null;
    avatarUrl?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;

    userId?: string | null;
    password?: string | null;

    attachments?: string[] | null;
    creditLimit?: number | null;

    isActive: boolean;
    isCustomer: boolean;
    isSupplier: boolean;
    isStakeholder: boolean;
    isDefault: boolean;
    isBusiness: boolean;
    creditDays?: number;

    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;

    arAccountId?: string | null;
    apAccountId?: string | null;
    equityAccountId?: string | null;
    lotteryAccountId?: string | null;
};

export type ContactIndividual = {
    id: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    bio?: string | null;
    address?: string | null;
    contactId: string;
    createdAt: string;
    updatedAt: string;
};