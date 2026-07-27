import { useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Bell, Info } from "lucide-react";
import { type NotificationItem } from "../api";
import { EntityLink } from "./entity-link";

interface NotificationDetailDialogProps {
    item: NotificationItem | null;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onMarkRead: (id: string) => Promise<void>;
}

export function NotificationDetailDialog({
    item,
    isOpen,
    onOpenChange,
    onMarkRead,
}: NotificationDetailDialogProps) {
    useEffect(() => {
        if (isOpen && item && !item.isRead) {
            void onMarkRead(item.notificationId);
        }
    }, [isOpen, item, onMarkRead]);

    if (!item) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader className="space-y-3">
                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-slate-50 text-slate-600">
                            {item.notification.type}
                        </Badge>
                        {item.isRead ? (
                            <Badge variant="secondary">Read</Badge>
                        ) : (
                            <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                                New
                            </Badge>
                        )}
                    </div>
                    <DialogTitle className="text-xl font-semibold leading-tight text-slate-900">
                        {item.notification.title}
                    </DialogTitle>
                    <DialogDescription className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(item.createdAt).toLocaleString()}
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-4 space-y-6">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                        <div className="flex gap-3">
                            <div className="mt-0.5 shrink-0">
                                <Info className="h-5 w-5 text-slate-400" />
                            </div>
                            <p className="text-sm leading-relaxed text-slate-700">
                                {item.notification.message}
                            </p>
                        </div>
                    </div>

                    {item.notification.referenceId && (
                        <div className="space-y-2">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Related Resource
                            </h4>
                            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all hover:border-blue-200 hover:shadow-md">
                                <div className="flex flex-col gap-0.5">
                                    <span className="text-xs text-slate-500">
                                        Type: {item.notification.referenceType}
                                    </span>
                                    <EntityLink
                                        type={item.notification.referenceType}
                                        id={item.notification.referenceId}
                                        className="text-base"
                                    />
                                </div>
                                <div className="rounded-full bg-blue-50 p-2 text-blue-600">
                                    <Bell className="h-4 w-4" />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="mt-6 sm:justify-end">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
