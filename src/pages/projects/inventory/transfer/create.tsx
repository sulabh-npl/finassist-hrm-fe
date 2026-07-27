import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Plus, Trash2, CheckCircle2, Receipt, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useProject } from "@/providers/project-provider";
import type { Location, SKU, SKUBatch, SKUInstance } from "@/types/inventory";
import { createTransfer, type CreateTransferInput } from "./api";
import { getLocations } from "../locations/api";
import { getAllSKUs } from "../products/sku.api";
import { useProjectRef } from "@/hooks/use-project-ref";
import {
    clampOrRejectRestrictedDate,
    combineDateWithCurrentLocalTimeString,
    getDatePart,
    getTodayInputDate,
    parseLocalDateTimeString,
    RESTRICTED_MIN_DATE,
} from "@/utils/restricted-date";
import DateInput from "@/components/base/DateInput";
import SearchSelect from "@/components/modules/search-select";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { getAllBatches, getAllInstances } from "../products/api";

// --- SUB-COMPONENTS FOR MODALS ---

const TransferBatchModal = ({ batches, selectedBatchId, onSave, isMissing }: any) => {
    const [open, setOpen] = useState(false);
    const [draftId, setDraftId] = useState(selectedBatchId || "");
    const selectedBatch = batches?.find((b: any) => b.id === selectedBatchId);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    size="sm"
                    variant={isMissing ? "destructive" : "outline"}
                    className="h-7 text-xs px-2"
                >
                    {isMissing ? (
                        <AlertCircle className="w-3 h-3 mr-1" />
                    ) : (
                        <CheckCircle2 className="w-3 h-3 mr-1 text-green-600" />
                    )}
                    {selectedBatch ? selectedBatch.batchNumber : "Select Batch"}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Select Batch to Transfer</DialogTitle>
                </DialogHeader>
                <div className="py-4">
                    <select
                        className="h-10 w-full rounded-md border border-slate-300 bg-white px-3"
                        value={draftId}
                        onChange={(e) => setDraftId(e.target.value)}
                    >
                        <option value="" disabled>
                            -- Select a batch --
                        </option>
                        {batches?.map((b: any) => (
                            <option key={b.id} value={b.id}>
                                {b.batchNumber}{" "}
                                {b.expiryDate
                                    ? `(Exp: ${new Date(b.expiryDate).toLocaleDateString()})`
                                    : ""}
                            </option>
                        ))}
                    </select>
                </div>
                <DialogFooter>
                    <Button
                        onClick={() => {
                            onSave(draftId);
                            setOpen(false);
                        }}
                        disabled={!draftId}
                    >
                        Confirm
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const TransferSerialModal = ({ quantity, instances, initialIds, onSave, isMissing }: any) => {
    const [open, setOpen] = useState(false);
    const [draftIds, setDraftIds] = useState<string[]>(initialIds || []);

    const toggle = (id: string) => {
        setDraftIds((prev) =>
            prev.includes(id)
                ? prev.filter((i) => i !== id)
                : prev.length < quantity
                  ? [...prev, id]
                  : prev,
        );
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(val) => {
                if (val) setDraftIds(initialIds || []);
                setOpen(val);
            }}
        >
            <DialogTrigger asChild>
                <Button
                    size="sm"
                    variant={isMissing ? "destructive" : "outline"}
                    className="h-7 text-xs px-2"
                >
                    {isMissing ? (
                        <AlertCircle className="w-3 h-3 mr-1" />
                    ) : (
                        <CheckCircle2 className="w-3 h-3 mr-1 text-green-600" />
                    )}
                    {initialIds?.length
                        ? `${initialIds.length}/${quantity} Selected`
                        : "Select Serials"}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Select Serials to Transfer</DialogTitle>
                    <p className="text-sm text-slate-500">
                        Selected: {draftIds.length} of {quantity}
                    </p>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto py-2 grid gap-2">
                    {instances?.length === 0 ? (
                        <p className="text-sm text-slate-500 italic text-center py-4">
                            No serial numbers available.
                        </p>
                    ) : (
                        instances?.map((inst: any) => {
                            const isSelected = draftIds.includes(inst.id);
                            const isDisabled = !isSelected && draftIds.length >= quantity;

                            return (
                                <label
                                    key={inst.id}
                                    className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${isSelected ? "border-slate-900 bg-slate-50" : isDisabled ? "opacity-50 cursor-not-allowed" : "hover:bg-slate-50"}`}
                                >
                                    <span className="text-sm font-medium">{inst.serialNumber}</span>
                                    <input
                                        type="checkbox"
                                        className="w-4 h-4"
                                        checked={isSelected}
                                        disabled={isDisabled}
                                        onChange={() => toggle(inst.id)}
                                    />
                                </label>
                            );
                        })
                    )}
                </div>
                <DialogFooter>
                    <Button
                        onClick={() => {
                            onSave(draftIds);
                            setOpen(false);
                        }}
                    >
                        Confirm Selection
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

// --- MAIN TYPES & COMPONENT ---

type TransferItemForm = {
    skuId: string;
    quantity: string;
    batchId?: string;
    instanceIds?: string[];
};

type TransferForm = {
    fromLocationId: string;
    toLocationId: string;
    reference: string;
    note: string;
    date: string;
    items: TransferItemForm[];
};

const EMPTY_ITEM: TransferItemForm = {
    skuId: "",
    quantity: "1",
};

const EMPTY_FORM: TransferForm = {
    fromLocationId: "",
    toLocationId: "",
    reference: "",
    note: "",
    date: combineDateWithCurrentLocalTimeString(getTodayInputDate()),
    items: [{ ...EMPTY_ITEM }],
};

const toPositiveNumber = (value: string): number => {
    const next = Number(value);
    return Number.isFinite(next) && next > 0 ? next : 0;
};

export default function CreateInventoryTransferPage() {
    const navigate = useNavigate();
    const { projectId } = useProject();

    const [locations, setLocations] = useState<Location[]>([]);
    const [skus, setSKU] = useState<SKU[]>([]);
    const [batches, setBatches] = useState<{ [key: string]: SKUBatch[] }>({});
    const [instances, setInstances] = useState<{ [key: string]: SKUInstance[] }>({});

    const [loadingData, setLoadingData] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [form, setForm] = useState<TransferForm>(EMPTY_FORM);
    const [, setDateError] = useState<string | null>(null);

    const { reference: apiRef } = useProjectRef(projectId, "STOCK_TRANSFER");
    const listPath = `/dash/projects/${projectId}/inventory/transfers`;

    useEffect(() => {
        if (apiRef && !form.reference) {
            setForm((prev) => ({ ...prev, reference: apiRef }));
        }
    }, [apiRef, form.reference]);

    useEffect(() => {
        const loadFormData = async () => {
            if (!projectId) return;
            try {
                setLoadingData(true);
                const [locs, skusRes] = await Promise.all([
                    getLocations(projectId),
                    getAllSKUs(projectId, { manageStock: true }),
                ]);
                setLocations(locs);
                setSKU(skusRes);
            } catch {
                setLocations([]);
                setSKU([]);
            } finally {
                setLoadingData(false);
            }
        };
        void loadFormData();
    }, [projectId]);

    // Fetch batches/instances dynamically for selected SKUs
    useEffect(() => {
        if (!projectId) return;
        const fetchTrackingData = async () => {
            for (const item of form.items) {
                if (!item.skuId) continue;
                const sku = skus.find((s) => s.id === item.skuId);

                if (sku?.hasBatches && !batches[item.skuId]) {
                    getAllBatches(projectId, {
                        skuId: item.skuId,
                        isActive: true,
                        page: 1,
                        limit: 100,
                    })
                        .then((res) => setBatches((p) => ({ ...p, [item.skuId]: res.data || [] })))
                        .catch(console.error);
                }
                if (sku?.hasInstances && !instances[item.skuId]) {
                    getAllInstances(projectId, {
                        skuId: item.skuId,
                        isActive: true,
                        page: 1,
                        limit: 100,
                    })
                        .then((res) =>
                            setInstances((p) => ({ ...p, [item.skuId]: res.data || [] })),
                        )
                        .catch(console.error);
                }
            }
        };
        fetchTrackingData();
    }, [form.items, skus, projectId, batches, instances]);

    const selectedSKUs = useMemo(
        () => new Set(form.items.map((item) => item.skuId).filter(Boolean)),
        [form.items],
    );

    const updateItem = (index: number, updates: Partial<TransferItemForm>) => {
        setForm((prev) => {
            const nextItems = [...prev.items];
            nextItems[index] = { ...nextItems[index], ...updates };
            return { ...prev, items: nextItems };
        });
    };

    const buildPayload = (): CreateTransferInput | null => {
        const fromLocationId = form.fromLocationId.trim();
        const toLocationId = form.toLocationId.trim();

        if (!fromLocationId || !toLocationId) {
            setError("Source and destination locations are required");
            return null;
        }
        if (fromLocationId === toLocationId) {
            setError("Source and destination locations must be different");
            return null;
        }

        const dateVerdict = clampOrRejectRestrictedDate(getDatePart(form.date));
        if (!dateVerdict.ok) {
            const msg =
                dateVerdict.reason === "before_min"
                    ? `Date cannot be before ${RESTRICTED_MIN_DATE}.`
                    : "Invalid date.";
            setDateError(msg);
            setError(msg);
            return null;
        }
        setDateError(null);

        const payloadItems: any[] = [];

        for (const item of form.items) {
            if (!item.skuId || toPositiveNumber(item.quantity) <= 0) continue;

            const sku = skus.find((s) => s.id === item.skuId);
            const qty = toPositiveNumber(item.quantity);
            const needsSerial = sku?.hasInstances;

            // Missing tracking validation
            if (sku?.hasBatches && !item.batchId) {
                setError(`Select a batch for ${sku.name}`);
                return null;
            }
            if (needsSerial && item.instanceIds?.length !== qty) {
                setError(`Provide exactly ${qty} serial(s) for ${sku.name}`);
                return null;
            }

            // Backend breakdown logic
            const baseItem = {
                skuId: item.skuId,
                batchId: item.batchId,
            };

            if (needsSerial && item.instanceIds) {
                // Split into lines of quantity 1
                item.instanceIds.forEach((id) =>
                    payloadItems.push({ ...baseItem, quantity: 1, instanceId: id }),
                );
            } else {
                payloadItems.push({ ...baseItem, quantity: qty });
            }
        }

        if (!payloadItems.length) {
            setError("At least one valid item is required");
            return null;
        }

        const parsedDate = parseLocalDateTimeString(form.date);
        if (!parsedDate) {
            setError("Invalid date.");
            return null;
        }

        return {
            fromLocationId,
            toLocationId,
            reference: form.reference.trim() || undefined,
            note: form.note.trim() || undefined,
            date: parsedDate,
            items: payloadItems,
        };
    };

    const handleSubmit = async () => {
        if (!projectId) return setError("Missing project context");
        const payload = buildPayload();
        if (!payload) return;

        try {
            setSaving(true);
            setError(null);
            const created = await createTransfer(projectId, payload);
            navigate(`${listPath}/${created.id}`);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to create stock transfer");
        } finally {
            setSaving(false);
        }
    };

    const totalQuantity = form.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    const totalItemsCount = form.items.filter((item) => item.skuId).length;
    const fromLocationName = locations.find((l) => l.id === form.fromLocationId)?.name || "Not selected";
    const toLocationName = locations.find((l) => l.id === form.toLocationId)?.name || "Not selected";

    return (
        <div className="text-slate-900 font-sans">
            <div className="space-y-4">
                {/* Header Section */}
                <header className="space-y-2">
                    <Link
                        to={listPath}
                        className="inline-flex items-center text-sm text-slate-600 hover:text-slate-900 transition-colors"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Transfers
                    </Link>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Create Transfer
                    </h1>
                </header>

                {error && (
                    <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                        <AlertCircle className="h-5 w-5 text-red-500" />
                        <p className="font-medium">{error}</p>
                    </div>
                )}

                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* Left Column - Main Form */}
                    <div className="space-y-6 lg:col-span-8 xl:col-span-8">
                        {/* Details Card */}
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                            <div className="flex items-center gap-3 border-b border-slate-100 bg-[#F4F4F5] px-6 py-4">
                                <Receipt className="h-5 w-5 text-slate-600" />
                                <h2 className="text-base font-semibold text-slate-800">
                                    Transfer Details
                                </h2>
                            </div>
                            <div className="p-6 space-y-6">
                                <div className="grid gap-6 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label>From Location *</Label>
                                        <select
                                            className="flex h-10 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-slate-950"
                                            value={form.fromLocationId}
                                            onChange={(e) =>
                                                setForm((p) => ({ ...p, fromLocationId: e.target.value }))
                                            }
                                            disabled={loadingData}
                                        >
                                            <option value="">Select source...</option>
                                            {locations.map((loc) => (
                                                <option key={loc.id} value={loc.id}>
                                                    {loc.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label>To Location *</Label>
                                        <select
                                            className="flex h-10 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-slate-950"
                                            value={form.toLocationId}
                                            onChange={(e) =>
                                                setForm((p) => ({ ...p, toLocationId: e.target.value }))
                                            }
                                            disabled={loadingData}
                                        >
                                            <option value="">Select destination...</option>
                                            {locations.map((loc) => (
                                                <option key={loc.id} value={loc.id}>
                                                    {loc.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Date *</Label>
                                        <DateInput
                                            value={getDatePart(form.date)}
                                            onChange={(val) => setForm((p) => ({ ...p, date: val }))}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Reference</Label>
                                        <Input
                                            placeholder="e.g. TRN-001"
                                            value={form.reference}
                                            onChange={(e) =>
                                                setForm((p) => ({ ...p, reference: e.target.value }))
                                            }
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Note</Label>
                                    <Textarea
                                        placeholder="Add context for this transfer..."
                                        className="min-h-[80px]"
                                        value={form.note}
                                        onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Items Card */}
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                            <div className="flex items-center justify-between border-b border-slate-100 bg-[#F4F4F5] px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <Plus className="h-5 w-5 text-slate-600" />
                                    <h2 className="text-base font-semibold text-slate-800">
                                        Transfer Items
                                    </h2>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setForm((p) => ({ ...p, items: [...p.items, { ...EMPTY_ITEM }] }))
                                    }
                                    className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 gap-1.5"
                                >
                                    <Plus className="h-4 w-4" /> Add Item
                                </Button>
                            </div>

                            <div className="p-6 space-y-4">
                                <div className="hidden px-2 pb-1 text-xs font-medium uppercase tracking-wider text-slate-500 md:grid md:grid-cols-[minmax(0,1fr)_140px_50px] gap-3">
                                    <div>SKU Details</div>
                                    <div>Quantity</div>
                                    <div className="text-center">Action</div>
                                </div>

                                <div className="space-y-3">
                                    {form.items.map((item, index) => {
                                        const sku = skus.find((s) => s.id === item.skuId);
                                        const qty = Number(item.quantity) || 1;

                                        const isBatchMissing = sku?.hasBatches && !item.batchId;
                                        const isSerialMissing =
                                            sku?.hasInstances && item.instanceIds?.length !== qty;

                                        return (
                                            <div
                                                key={index}
                                                className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:border-0 md:bg-transparent md:p-0 md:shadow-none md:grid-cols-[minmax(0,1fr)_140px_50px] md:items-start"
                                            >
                                                <div className="flex flex-col gap-2">
                                                    <div className="py-0.5">
                                                        <SearchSelect
                                                            options={skus
                                                                .filter(
                                                                    (product) =>
                                                                        product.id === item.skuId ||
                                                                        !selectedSKUs.has(product.id),
                                                                )
                                                                .map((s) => ({ value: s.id, label: s.name }))}
                                                            value={item.skuId}
                                                            onSelect={(val) =>
                                                                updateItem(index, {
                                                                    skuId: val,
                                                                    batchId: undefined,
                                                                    instanceIds: [],
                                                                })
                                                            }
                                                            placeholder="Search SKU..."
                                                        />
                                                    </div>

                                                    {/* Tracking Buttons */}
                                                    {(sku?.hasBatches || sku?.hasInstances) && (
                                                        <div className="flex gap-2 flex-wrap">
                                                            {sku.hasBatches && (
                                                                <TransferBatchModal
                                                                    batches={batches[sku.id] || []}
                                                                    selectedBatchId={item.batchId}
                                                                    isMissing={isBatchMissing}
                                                                    onSave={(id: string) =>
                                                                        updateItem(index, { batchId: id })
                                                                    }
                                                                />
                                                            )}
                                                            {sku.hasInstances && (
                                                                <TransferSerialModal
                                                                    quantity={qty}
                                                                    instances={instances[sku.id] || []}
                                                                    initialIds={item.instanceIds}
                                                                    isMissing={isSerialMissing}
                                                                    onSave={(ids: string[]) =>
                                                                        updateItem(index, { instanceIds: ids })
                                                                    }
                                                                />
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                <Input
                                                    type="number"
                                                    min="1"
                                                    placeholder="Qty"
                                                    value={item.quantity}
                                                    onChange={(e) =>
                                                        updateItem(index, { quantity: e.target.value })
                                                    }
                                                    className="h-10"
                                                />

                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-full text-slate-400 hover:bg-red-50 hover:text-red-600 md:w-auto h-10"
                                                    onClick={() =>
                                                        setForm((p) => ({
                                                            ...p,
                                                            items: p.items.filter((_, i) => i !== index),
                                                        }))
                                                    }
                                                    disabled={form.items.length <= 1}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Summary & Action Card */}
                    <div className="lg:col-span-4 xl:col-span-4 sticky top-6">
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                            {/* Dark Navy Header */}
                            <div className="bg-[#171A21] rounded-t-xl px-6 py-4 flex items-center gap-3 text-white">
                                <Receipt className="h-5 w-5 text-slate-300" />
                                <h2 className="text-base font-medium">Summary</h2>
                            </div>

                            <div className="p-6 space-y-6">
                                <div className="space-y-4 text-sm">
                                    <div className="flex items-center justify-between text-slate-600">
                                        <span>From Location</span>
                                        <span className="font-medium text-slate-900">{fromLocationName}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-slate-600">
                                        <span>To Location</span>
                                        <span className="font-medium text-slate-900">{toLocationName}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-slate-600">
                                        <span>Items Count</span>
                                        <span className="font-medium text-slate-900">{totalItemsCount}</span>
                                    </div>
                                    <div className="border-t border-dashed border-slate-200 pt-4 flex items-center justify-between">
                                        <span className="text-base font-medium text-slate-900">Total Quantity</span>
                                        <span className="text-2xl font-bold text-slate-900 tracking-tight">{totalQuantity}</span>
                                    </div>
                                </div>

                                <div className="space-y-3 pt-2">
                                    <Button
                                        onClick={handleSubmit}
                                        disabled={saving || loadingData}
                                        className="w-full bg-[#171A21] text-white hover:bg-slate-800 h-11 text-sm font-medium rounded-md shadow-sm"
                                    >
                                        {saving ? (
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        ) : (
                                            "Create Transfer"
                                        )}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        asChild
                                        className="w-full h-11 text-sm font-medium text-slate-700 border-slate-200 hover:bg-slate-50"
                                    >
                                        <Link to={listPath}>Cancel</Link>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
