import { useEffect, useState } from "react";
import { useProject } from "@/providers/project-provider";
import { getInstanceById } from "@/pages/projects/inventory/products/api";
import type { SKUInstanceDetail, SKUInstanceHistoryEntry, SKUInstance } from "@/types/inventory";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatAmount } from "@/utils/currency";
import { formatDateTime } from "@/utils/date";
import { InstanceDialog } from "@/pages/projects/inventory/products/instance-dialog";
import { Button } from "../ui/button";

const KIND_LABEL: Record<SKUInstanceHistoryEntry["kind"], string> = {
    PURCHASE: "Purchased",
    SALE: "Sold",
    TRANSFER: "Transferred",
    ADJUSTMENT_INCREASE: "Added (Adjustment)",
    ADJUSTMENT_DECREASE: "Removed (Adjustment)",
    RETURN: "Returned by Customer",
    VENDOR_RETURN: "Returned to Vendor",
};

const isVendorSide = (kind: SKUInstanceHistoryEntry["kind"]) =>
    kind === "PURCHASE" || kind === "VENDOR_RETURN";

interface SerialHistoryDialogProps {
    instanceId: string | null;
    onClose: () => void;
}

export function SerialHistoryDialog({ instanceId, onClose }: SerialHistoryDialogProps) {
    const { projectId } = useProject();
    const [detail, setDetail] = useState<SKUInstanceDetail | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);

    useEffect(() => {
        if (!instanceId || !projectId) {
            setDetail(null);
            setError(null);
            return;
        }
        setLoading(true);
        setError(null);
        getInstanceById(projectId, instanceId)
            .then(setDetail)
            .catch(() => setError("Could not load serial number history."))
            .finally(() => setLoading(false));
    }, [instanceId, projectId]);

    return (
        <Dialog open={!!instanceId} onOpenChange={(open) => !open && onClose()}>

            <InstanceDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                instance={detail as SKUInstance}
                onSuccess={(updatedInstance) => {
                    setDetail((prev) => (prev ? { ...prev, ...updatedInstance } : prev));
                }}
            />
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Serial No: {detail?.serialNumber || "—"} 
                            <Button
                                variant="outline"
                                size="sm"
                                style={{ marginLeft: "8px" }}
                                onClick={() => {
                                    setDialogOpen(true);
                                }}
                            >
                                Edit
                            </Button></DialogTitle>
                    <DialogDescription>
                        {detail?.sku?.name}
                        {detail?.sku?.code ? ` (${detail.sku.code})` : ""}
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                    </div>
                ) : error ? (
                    <p className="text-sm text-destructive">{error}</p>
                ) : detail ? (
                    <div className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto">
                        <div className="grid grid-cols-2 gap-2 text-sm">
                            <div className="text-muted-foreground">Status</div>
                            <div>
                                {detail.remainingQuantity > 0 ? "In Inventory" : "Not in Inventory"}
                            </div>

                            <div className="text-muted-foreground">Location</div>
                            <div>{detail.location?.name || "-"}</div>

                            <div className="text-muted-foreground">Batch</div>
                            <div>{detail.batch?.batchNumber || "-"}</div>

                            <div className="text-muted-foreground">Description</div>
                            <div>{detail.description || "-"}</div>

                        </div>

                        <div>
                            <div className="mb-2 text-sm font-medium">History</div>
                            {detail.history.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No history found.</p>
                            ) : (
                                <div className="flex flex-col gap-2">
                                    {detail.history.map((entry, index) => (
                                        <div key={index} className="rounded-md border p-2 text-sm">
                                            <div className="flex items-center justify-between">
                                                <Badge variant="secondary">
                                                    {KIND_LABEL[entry.kind]}
                                                </Badge>
                                                <span className="whitespace-nowrap text-muted-foreground">
                                                    {formatDateTime(entry.date)}
                                                </span>
                                            </div>
                                            <div className="mt-1.5 flex flex-col gap-0.5 text-muted-foreground">
                                                {entry.reference ? (
                                                    <span className="text-foreground">
                                                        Bill No: {entry.reference}
                                                    </span>
                                                ) : null}
                                                {entry.contact?.name ? (
                                                    <span>
                                                        {isVendorSide(entry.kind) ? "Vendor" : "Customer"}:{" "}
                                                        {entry.contact.name}
                                                    </span>
                                                ) : null}
                                                {typeof entry.rate === "number" ? (
                                                    <span>Price: {formatAmount(entry.rate)}</span>
                                                ) : null}
                                                {typeof entry.orderQuantity === "number" &&
                                                entry.orderQuantity !== entry.quantity ? (
                                                    <span>
                                                        Qty of same product in this bill:{" "}
                                                        {entry.orderQuantity}
                                                    </span>
                                                ) : null}
                                                {entry.kind === "TRANSFER" ? (
                                                    <span>
                                                        {entry.fromLocationName || "-"} →{" "}
                                                        {entry.toLocationName || "-"}
                                                    </span>
                                                ) : entry.locationName ? (
                                                    <span>Location: {entry.locationName}</span>
                                                ) : null}
                                                {entry.remarks ? (
                                                    <span>Remarks: {entry.remarks}</span>
                                                ) : null}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ) : null}
            </DialogContent>
        </Dialog>
    );
}
