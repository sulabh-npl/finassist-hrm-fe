import { z } from "zod";
import { apiClient } from "../../utils/api";
import type { User } from "../../types/main";
import type { APIResponse } from "../../types/utils";
import type { ProjectInvite } from "@/types/project";

// Validation Schemas
export const registerSchema = z.object({
    name: z.string().min(1, "Name is required").max(100, "Name too long"),
    email: z.string().email("Invalid email format"),
    password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
    email: z.string().email("Invalid email format"),
    password: z.string().min(6, "Password must be at least 6 characters"),
});

export const googleLoginSchema = z.object({
    token: z.string().min(1, "Google ID token is required"),
});

export const verifyEmailSchema = z.object({
    token: z.string().min(1, "Verification token is required"),
});

export const forgotPasswordSchema = z.object({
    email: z.string().email("Invalid email format"),
});

export const resetPasswordSchema = z
    .object({
        token: z.string().min(1, "Reset token is required"),
        newPassword: z.string().min(6, "New password must be at least 6 characters"),
        confirmPassword: z.string().min(1, "Password confirmation is required"),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Passwords don't match",
        path: ["confirmPassword"],
    });

export const resendVerificationEmailSchema = z.object({
    email: z.string().email("Invalid email format"),
});

export const updateProfileSchema = z.object({
    name: z.string().min(1, "Name is required").max(100, "Name too long").optional(),
    bio: z.string().max(1000, "Bio too long").optional(),
    phone: z.string().max(20, "Phone number too long").optional(),
    avatar: z.string().url("Invalid URL format").optional(),
    address: z.string().max(200, "Address too long").optional(),
    defaultProjectId: z.string().optional(),
});

export const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, "Current password is required"),
        newPassword: z.string().min(6, "New password must be at least 6 characters"),
        confirmPassword: z.string().min(1, "Password confirmation is required"),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Passwords don't match",
        path: ["confirmPassword"],
    });

// Type exports
export type RegisterFormData = z.infer<typeof registerSchema>;
export type LoginFormData = z.infer<typeof loginSchema>;
export type GoogleLoginFormData = z.infer<typeof googleLoginSchema>;
export type VerifyEmailFormData = z.infer<typeof verifyEmailSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
export type ResendVerificationEmailFormData = z.infer<typeof resendVerificationEmailSchema>;
export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

// API Functions
export const RegisterAPI = async (data: RegisterFormData): Promise<User> => {
    const response = await apiClient.post("/auth/register", data);
    return response.data.data;
};

export const LoginAPI = async (data: LoginFormData): Promise<User> => {
    const response = await apiClient.post("/auth/login", data);
    return response.data.data;
};

export const VerifyEmailAPI = async (data: VerifyEmailFormData): Promise<void> => {
    await apiClient.post("/auth/verify-email", data);
};

export const ForgotPasswordAPI = async (data: ForgotPasswordFormData): Promise<void> => {
    await apiClient.post("/auth/forgot-password", data);
};

export const ResetPasswordAPI = async (data: ResetPasswordFormData): Promise<void> => {
    await apiClient.post("/auth/reset-password", data);
};

export const ResendVerificationEmailAPI = async (
    data: ResendVerificationEmailFormData,
): Promise<void> => {
    await apiClient.post("/auth/resend-verification-email", data);
};

export const GoogleLoginAPI = async (token: string): Promise<User> => {
    const response = await apiClient.post("/auth/google-login", { token });
    return response.data.data;
};

export const RefreshTokenAPI = async (): Promise<void> => {
    await apiClient.post("/auth/refresh");
};

export const LogoutAPI = async (): Promise<void> => {
    await apiClient.post("/auth/logout");
};

export const GetProfileAPI = async (): Promise<User> => {
    const response = await apiClient.get("/auth/profile");
    return response.data.data;
};

export const UpdateProfileAPI = async (data: UpdateProfileFormData): Promise<User> => {
    const response = await apiClient.patch("/auth/profile", data);
    return response.data.data;
};

export const ChangePasswordAPI = async (data: ChangePasswordFormData): Promise<void> => {
    await apiClient.post("/auth/change-password", data);
};

export const GetUserInvitesAPI = async (): Promise<ProjectInvite[]> => {
    const response = await apiClient.get<APIResponse<ProjectInvite[]>>("/auth/invite");
    return response.data.data || [];
};

export const RespondToInviteAPI = async (
    inviteId: string,
    action: "accept" | "decline",
): Promise<void> => {
    await apiClient.post(`/auth/invite/${inviteId}`, { action });
};
