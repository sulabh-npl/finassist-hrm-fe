export type UserStatus = "UNVERIFIED" | "VERIFIED" | "SUSPENDED" | "DELETED";
export type UserRole = "USER" | "ADMIN" | "SUPER_ADMIN";

export type Partner = "ANTS" | "ONP";

export type User = {
    id: string;

    email: string;
    password: string;

    name: string;
    bio?: string;
    address?: string;
    avatar?: string;
    phone?: string;
    defaultProjectId?: string;
    status: UserStatus;
    role: UserRole;
    partner?: Partner;

    createdAt: string;
    updatedAt: string;

    lastPasswordChangeAt?: string;
    lastLoginAt?: string;
};
