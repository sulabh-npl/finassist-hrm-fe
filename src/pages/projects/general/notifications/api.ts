import { apiClient } from "@/utils/api";

// enum ReferenceType {
//   CONTACT
//   ACCOUNT
//   PRODUCT
//   OTHER
// }

// enum NotificationType {
//   GENERAL
//   INVENTORY
//   SALES
//   ACCOUNTING
// }

export type ReferenceType = "CONTACT" | "ACCOUNT" | "PRODUCT" | "OTHER";

export type NotificationType = "GENERAL" | "INVENTORY" | "SALES" | "ACCOUNTING";

export type NotificationItem = {
    id: string; // delivery id
    notificationId: string;
    isRead: boolean;
    readAt: string | null;
    isArchived: boolean;
    createdAt: string;
    notification: {
        id: string;
        title: string;
        message: string;

        type: NotificationType;
        referenceId: string | null;
        referenceType: ReferenceType | null;

        createdAt: string;
    };
};

export type Pagination = {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
};

export type ListNotificationsResponse = {
    success: boolean;
    data: NotificationItem[];
    pagination: Pagination;
};

export type ListNotificationsQuery = {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
};

export const listNotificationsAPI = async (
    projectId: string,
    params: ListNotificationsQuery = {},
): Promise<ListNotificationsResponse> => {
    const response = await apiClient.get(`/projects/${projectId}/notifications`, { params });
    return response.data;
};

export const markNotificationsReadAPI = async (
    projectId: string,
    notificationIds: string[],
): Promise<void> => {
    await apiClient.post(`/projects/${projectId}/notifications/read`, {
        notificationIds,
    });
};

export const deleteNotificationsAPI = async (
    projectId: string,
    notificationIds: string[],
): Promise<void> => {
    await apiClient.delete(`/projects/${projectId}/notifications`, {
        data: { notificationIds },
    });
};

export type NotificationStats = {
    unreadCount: number;
};

export const NOTIFICATION_STATS_UPDATED_EVENT = "project-notification-stats-updated";

export type NotificationStatsUpdatedDetail = {
    projectId: string;
    unreadCount?: number;
};

export const emitNotificationStatsUpdated = (detail: NotificationStatsUpdatedDetail) => {
    if (typeof window === "undefined") {
        return;
    }

    window.dispatchEvent(
        new CustomEvent<NotificationStatsUpdatedDetail>(NOTIFICATION_STATS_UPDATED_EVENT, {
            detail,
        }),
    );
};

export const getNotificationStatsAPI = async (projectId: string): Promise<NotificationStats> => {
    const response = await apiClient.get(`/projects/${projectId}/notifications/stats`);
    return response.data.data;
};
