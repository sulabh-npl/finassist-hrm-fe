import { Link } from "react-router-dom";
import { Button } from "../ui/button";
import { useProject } from "@/providers/project-provider";
import { IoNotificationsOutline } from "react-icons/io5";
import { useCallback, useEffect, useState } from "react";
import {
    getNotificationStatsAPI,
    NOTIFICATION_STATS_UPDATED_EVENT,
    type NotificationStatsUpdatedDetail,
} from "@/pages/projects/general/notifications/api";

const NotificationBell = () => {
    const { projectId } = useProject();
    const [unreadNotifications, setUnreadNotifications] = useState<number>(0);

    const fetchStats = useCallback(async (targetProjectId: string) => {
        try {
            const notificationStats = await getNotificationStatsAPI(targetProjectId);
            setUnreadNotifications((prev) =>
                prev === notificationStats.unreadCount ? prev : notificationStats.unreadCount,
            );
        } catch (error) {
            console.error("Failed to fetch project stats:", error);
        }
    }, []);

    // 1. Fixed the double-render trap here
    useEffect(() => {
        if (!projectId) {
            setUnreadNotifications(0);
            return;
        }
        void fetchStats(projectId);
    }, [fetchStats, projectId]);

    useEffect(() => {
        if (!projectId) return;

        const onStatsUpdated = (event: Event) => {
            const customEvent = event as CustomEvent<NotificationStatsUpdatedDetail>;
            if (customEvent.detail?.projectId !== projectId) return;

            if (typeof customEvent.detail.unreadCount === "number") {
                const nextUnread = customEvent.detail.unreadCount;
                setUnreadNotifications((prev) => (prev === nextUnread ? prev : nextUnread));
                return;
            }

            void fetchStats(projectId);
        };

        window.addEventListener(NOTIFICATION_STATS_UPDATED_EVENT, onStatsUpdated);
        return () => {
            window.removeEventListener(NOTIFICATION_STATS_UPDATED_EVENT, onStatsUpdated);
        };
    }, [fetchStats, projectId]);

    return (
        <Link to={`/dash/projects/${projectId}/base/inbox`} className="relative">
            <Button
                variant="ghost"
                size="icon"
                className="relative h-8 w-8  text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                type="button"
            >
                <IoNotificationsOutline className="h-5 w-5" />
                {unreadNotifications > 0 && (
                    <span className="absolute top-0 right-0 flex items-center justify-center rounded-full  bg-red-500 px-1 text-[12px] text-white dark:border-slate-950">
                        {unreadNotifications > 99 ? "99+" : unreadNotifications}
                    </span>
                )}
            </Button>
        </Link>
    );
};

export default NotificationBell;
