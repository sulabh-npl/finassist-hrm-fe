import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useQuerySync } from "@/hooks/use-query-sync";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    deleteNotificationsAPI,
    emitNotificationStatsUpdated,
    listNotificationsAPI,
    markNotificationsReadAPI,
    type NotificationItem,
    type Pagination,
} from "./api";
import { useProject } from "@/providers/project-provider";
import PaginationFooter from "@/components/modules/pagination-footer";
import { EntityLink } from "./components/entity-link";
import { NotificationDetailDialog } from "./components/notification-detail-dialog";
import ListLayout from "@/layouts/ListLayout";

const DEFAULT_PAGINATION: Pagination = {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
};

const notificationsQuerySchema = z.object({
    page: z.coerce.number().default(1),
    limit: z.coerce.number().default(20),
    unreadOnly: z.coerce.boolean().default(false),
});

type NotificationsQuery = z.infer<typeof notificationsQuerySchema>;

export default function NotificationsPage() {
    const { projectId } = useProject();

    const { params, stableParams, setParams } = useQuerySync<NotificationsQuery>({
        schema: notificationsQuerySchema,
        defaults: {
            page: 1,
            limit: 20,
            unreadOnly: false,
        },
    });

    const [items, setItems] = useState<NotificationItem[]>([]);
    const [paginationInfo, setPaginationInfo] = useState<Pagination>(DEFAULT_PAGINATION);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [bulkLoading, setBulkLoading] = useState<"read" | "delete" | null>(null);
    const [rowLoadingId, setRowLoadingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Dialog state
    const [selectedItem, setSelectedItem] = useState<NotificationItem | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const unreadCount = useMemo(() => items.filter((item) => !item.isRead).length, [items]);

    const allSelected = useMemo(() => {
        if (!items.length) {
            return false;
        }
        return items.every((item) => selectedIds.includes(item.notificationId));
    }, [items, selectedIds]);

    const fetchNotifications = async () => {
        if (!projectId) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const res = await listNotificationsAPI(projectId, {
                page: stableParams.page,
                limit: stableParams.limit,
                ...(stableParams.unreadOnly ? { unreadOnly: true } : {}),
            });

            setItems(res.data);
            setPaginationInfo(res.pagination || DEFAULT_PAGINATION);
            setSelectedIds([]);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to load notifications");
            setItems([]);
            setPaginationInfo(DEFAULT_PAGINATION);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void fetchNotifications();
    }, [projectId, stableParams]);

    const toggleAll = (checked: boolean) => {
        if (!checked) {
            setSelectedIds([]);
            return;
        }
        setSelectedIds(items.map((item) => item.notificationId));
    };

    const toggleOne = (notificationId: string, checked: boolean) => {
        if (checked) {
            setSelectedIds((prev) => Array.from(new Set([...prev, notificationId])));
            return;
        }
        setSelectedIds((prev) => prev.filter((id) => id !== notificationId));
    };

    const markReadInState = (notificationIds: string[]) => {
        const markedSet = new Set(notificationIds);

        setItems((prev) =>
            prev.map((item) =>
                markedSet.has(item.notificationId)
                    ? { ...item, isRead: true, readAt: item.readAt ?? new Date().toISOString() }
                    : item,
            ),
        );
        setSelectedIds((prev) => prev.filter((id) => !markedSet.has(id)));

        // Update selected item if it's currently open in dialog
        setSelectedItem((prev) =>
            prev && markedSet.has(prev.notificationId)
                ? { ...prev, isRead: true, readAt: prev.readAt ?? new Date().toISOString() }
                : prev,
        );

        if (projectId) {
            emitNotificationStatsUpdated({ projectId });
        }
    };

    const deleteInState = (notificationIds: string[]) => {
        const deleteSet = new Set(notificationIds);
        const remainingItems = items.filter((item) => !deleteSet.has(item.notificationId));

        setItems(remainingItems);
        setSelectedIds((prev) => prev.filter((id) => !deleteSet.has(id)));

        setPaginationInfo((prev) => ({
            ...prev,
            total: Math.max(0, prev.total - notificationIds.length),
        }));

        if (projectId) {
            emitNotificationStatsUpdated({ projectId });
        }

        const deletedCurrentPageItems = notificationIds.filter((id) =>
            items.some((item) => item.notificationId === id),
        ).length;
        const allCurrentPageItemsDeleted =
            deletedCurrentPageItems > 0 && deletedCurrentPageItems === items.length;

        if (allCurrentPageItemsDeleted && paginationInfo.hasPrev) {
            setParams({ page: Math.max(1, stableParams.page - 1) });
        }
    };

    const handleMarkRead = async () => {
        if (!projectId || !selectedIds.length) {
            return;
        }

        try {
            setBulkLoading("read");
            setError(null);
            await markNotificationsReadAPI(projectId, selectedIds);
            markReadInState(selectedIds);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to mark notifications as read");
        } finally {
            setBulkLoading(null);
        }
    };

    const handleDelete = async () => {
        if (!projectId || !selectedIds.length) {
            return;
        }

        try {
            setBulkLoading("delete");
            setError(null);
            await deleteNotificationsAPI(projectId, selectedIds);
            deleteInState(selectedIds);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to delete notifications");
        } finally {
            setBulkLoading(null);
        }
    };

    const handleMarkSingleRead = async (notificationId: string) => {
        if (!projectId) {
            return;
        }

        try {
            setRowLoadingId(notificationId);
            setError(null);
            await markNotificationsReadAPI(projectId, [notificationId]);
            markReadInState([notificationId]);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to mark notification as read");
        } finally {
            setRowLoadingId(null);
        }
    };

    const handleViewNotification = (item: NotificationItem) => {
        setSelectedItem(item);
        setIsDialogOpen(true);
    };

    return (
        // <section className="space-y-4">
        //     <header className="flex flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-end sm:justify-between">
        //         <div>
        //             <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        //                 Base Module
        //             </p>
        //             <h1 className="mt-1 text-xl font-semibold text-slate-900">Notifications</h1>
        //             <p className="mt-1 text-sm text-slate-600">
        //                 Event feed with bulk read and delete actions.
        //             </p>
        //         </div>
        //         <div className="flex items-center gap-2">
        //             <Badge variant="outline" className="h-8 px-3 text-xs text-slate-600">
        //                 Unread in page: {unreadCount}
        //             </Badge>
        //             <Badge variant="secondary" className="h-8 px-3 text-xs">
        //                 Total: {paginationInfo.total}
        //             </Badge>
        //         </div>
        //     </header>
        <ListLayout title="Notifications" subtitle="Event feed with bulk read and delete actions.">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                checked={params.unreadOnly}
                                onCheckedChange={(checked) => {
                                    setParams({ unreadOnly: Boolean(checked), page: 1 });
                                }}
                                aria-label="Unread only"
                            />
                            <span className="text-sm text-slate-700">Unread only</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                            <Badge variant="outline" className="h-8 px-3 text-xs text-slate-600">
                                Unread in page: {unreadCount}
                            </Badge>
                        )}
                        <Badge variant="secondary" className="h-8 px-3 text-xs">
                            Total: {paginationInfo.total}
                        </Badge>

                        <Button
                            variant="outline"
                            onClick={() => void handleMarkRead()}
                            disabled={!selectedIds.length || bulkLoading !== null}
                        >
                            {bulkLoading === "read" ? "Marking..." : "Mark as read"}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => void handleDelete()}
                            disabled={!selectedIds.length || bulkLoading !== null}
                        >
                            {bulkLoading === "delete" ? "Deleting..." : "Delete"}
                        </Button>
                    </div>
                </div>

                {error ? (
                    <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                        {error}
                    </p>
                ) : null}

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-10">
                                <Checkbox
                                    checked={allSelected}
                                    onCheckedChange={(checked) => toggleAll(Boolean(checked))}
                                    aria-label="Select all"
                                />
                            </TableHead>
                            <TableHead>Title</TableHead>
                            <TableHead>Message</TableHead>
                            <TableHead>Entity</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Created</TableHead>
                            <TableHead className="w-32 text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={7} className="py-8 text-center text-slate-500">
                                    Loading notifications...
                                </TableCell>
                            </TableRow>
                        ) : null}

                        {!loading && !items.length ? (
                            <TableRow>
                                <TableCell colSpan={7} className="py-8 text-center text-slate-500">
                                    No notifications found.
                                </TableCell>
                            </TableRow>
                        ) : null}

                        {!loading &&
                            items.map((item) => {
                                const selected = selectedIds.includes(item.notificationId);
                                return (
                                    <TableRow
                                        key={item.id}
                                        data-state={selected ? "selected" : undefined}
                                        className="cursor-pointer transition-colors hover:bg-slate-50/80"
                                        onClick={() => handleViewNotification(item)}
                                    >
                                        <TableCell onClick={(e) => e.stopPropagation()}>
                                            <Checkbox
                                                checked={selected}
                                                onCheckedChange={(checked) =>
                                                    toggleOne(item.notificationId, Boolean(checked))
                                                }
                                                aria-label={`Select ${item.notification.title}`}
                                            />
                                        </TableCell>
                                        <TableCell className="font-medium text-slate-900">
                                            <div className="flex items-center gap-2">
                                                {!item.isRead && (
                                                    <span className="relative flex h-2 w-2">
                                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75"></span>
                                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500"></span>
                                                    </span>
                                                )}
                                                {item.notification.title}
                                            </div>
                                        </TableCell>
                                        <TableCell className="max-w-[300px] truncate text-slate-700">
                                            {item.notification.message}
                                        </TableCell>
                                        <TableCell onClick={(e) => e.stopPropagation()}>
                                            <EntityLink
                                                type={item.notification.referenceType}
                                                id={item.notification.referenceId}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            {item.isRead ? (
                                                <Badge
                                                    variant="secondary"
                                                    className="font-normal opacity-70"
                                                >
                                                    Read
                                                </Badge>
                                            ) : (
                                                <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 border-blue-100 font-medium">
                                                    New
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-slate-500 text-xs">
                                            {new Date(item.createdAt).toLocaleString([], {
                                                dateStyle: "medium",
                                                timeStyle: "short",
                                            })}
                                        </TableCell>
                                        <TableCell
                                            className="text-right"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            {!item.isRead ? (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                                    onClick={() =>
                                                        void handleMarkSingleRead(
                                                            item.notificationId,
                                                        )
                                                    }
                                                    disabled={
                                                        bulkLoading !== null ||
                                                        rowLoadingId === item.notificationId
                                                    }
                                                >
                                                    {rowLoadingId === item.notificationId
                                                        ? "..."
                                                        : "Mark read"}
                                                </Button>
                                            ) : (
                                                <span className="text-xs text-slate-400 pr-4">
                                                    -
                                                </span>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                    </TableBody>
                </Table>

                <PaginationFooter
                    pagination={paginationInfo}
                    onPageChange={(newPage) => setParams({ page: newPage })}
                    onPageSizeChange={(newLimit) => {
                        setParams({ limit: newLimit, page: 1 });
                    }}
                    pageSizeOptions={[10, 20, 50, 100]}
                    entityName="Notifications"
                />
            </div>

            <NotificationDetailDialog
                item={selectedItem}
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                onMarkRead={handleMarkSingleRead}
            />
        </ListLayout>
    );
}
