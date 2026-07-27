import type { ProjectAccess, ProjectInvite, ProjectRole, ProjectPermission } from "@/types/project";
import type { APIResponse, PaginationResponse } from "@/types/utils";
import { apiClient } from "@/utils/api";

export async function getProjectUsers(projectId: string): Promise<ProjectAccess[]> {
    try {
        const response = await apiClient.get<APIResponse<ProjectAccess[]>>(
            `/projects/${projectId}/admin/users`,
        );
        return response.data.data || [];
    } catch (error) {
        console.error("Error fetching project users:", error);
        return [];
    }
}

export async function updateUserAccess(
    projectId: string,
    accessId: string,
    data: {
        accessLevel?: "ADMIN" | "STAFF";
        roleId?: string | null;
    },
): Promise<ProjectAccess | null> {
    const response = await apiClient.put<APIResponse<ProjectAccess>>(
        `/projects/${projectId}/admin/users/${accessId}`,
        data,
    );
    return response.data.data || null;
}

export async function removeUser(projectId: string, accessId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}/admin/users/${accessId}`);
}

export async function getProjectInvites(projectId: string): Promise<ProjectInvite[]> {
    const response = await apiClient.get<APIResponse<ProjectInvite[]>>(
        `/projects/${projectId}/admin/users/invite`,
    );
    return response.data.data || [];
}

export async function inviteUser(
    projectId: string,
    data: { email: string; roleId?: string },
): Promise<ProjectInvite | null> {
    const response = await apiClient.post<APIResponse<ProjectInvite>>(
        `/projects/${projectId}/admin/users/invite`,
        data,
    );
    return response.data.data || null;
}

export async function updateInvite(
    projectId: string,
    inviteId: string,
    data: {
        status?: "CANCELLED";
        roleId?: string | null;
    },
): Promise<ProjectInvite | null> {
    const response = await apiClient.put<APIResponse<ProjectInvite>>(
        `/projects/${projectId}/admin/users/invite/${inviteId}`,
        data,
    );
    return response.data.data || null;
}

// Roles CRUD

export type ListRolesParams = {
    page?: number;
    limit?: number;
};

export async function getProjectRoles(
    projectId: string,
    params: ListRolesParams = {},
): Promise<PaginationResponse<ProjectRole>> {
    const response = await apiClient.get<PaginationResponse<ProjectRole>>(
        `/projects/${projectId}/admin/roles`,
        { params },
    );
    const data = response.data;
    return data;
}

export type CreateRoleData = {
    name: string;
    allowedLocations?: string[];
    allowAllLocations?: boolean;
    access?: ProjectPermission[];
};

export async function createProjectRole(
    projectId: string,
    data: CreateRoleData,
): Promise<ProjectRole | null> {
    const response = await apiClient.post<APIResponse<ProjectRole>>(
        `/projects/${projectId}/admin/roles`,
        data,
    );
    return response.data.data || null;
}

export async function getProjectRoleById(
    projectId: string,
    roleId: string,
): Promise<ProjectRole | null> {
    const response = await apiClient.get<APIResponse<ProjectRole>>(
        `/projects/${projectId}/admin/roles/${roleId}`,
    );
    return response.data.data || null;
}

export async function updateProjectRole(
    projectId: string,
    roleId: string,
    data: Partial<CreateRoleData>,
): Promise<ProjectRole | null> {
    const response = await apiClient.put<APIResponse<ProjectRole>>(
        `/projects/${projectId}/admin/roles/${roleId}`,
        data,
    );
    return response.data.data || null;
}

export async function deleteProjectRole(projectId: string, roleId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}/admin/roles/${roleId}`);
}
