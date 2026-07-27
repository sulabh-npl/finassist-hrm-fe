import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Plus, Loader2, ChevronRight, ChevronDown, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/hooks/use-permissions";
import { useProject } from "@/providers/project-provider";
import type { Location, SKU, StockBalance } from "@/types/inventory";
import { createOpeningStock, getLocations, getOpeningStock } from "./api";
import { getAllSKUs, getSKUById } from "../products/sku.api";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import DateInput from "@/components/base/DateInput";
import { useSearchParams } from "../../hrm/router";

// ─── helpers ─────────────────────────────────────────────────────────────────

const toPositiveInteger = (value: string | number): number => {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.floor(n);
};

const toNonNegativeNumber = (value: string | number): number | undefined => {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return undefined;
    return n;
};

const getApiError = (error: unknown, fallback: string): string => {
    const res =
        typeof error === "object" && error !== null && "response" in error
            ? (error as { response?: { data?: { message?: unknown } } }).response?.data?.message
            : undefined;
    return typeof res === "string" ? res : fallback;
};

const fmtAmount = (n: number) =>
    new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(n);

// ─── types ────────────────────────────────────────────────────────────────────

interface DraftRow {
    id: string;
    locationId: string;
    quantity: string | number;
    rate: string | number;
    batchNumber: string;
    expiryDate: string;
    serialNumbers: string[];
}

// ─── SerialNumberManager ──────────────────────────────────────────────────────

function SerialNumberManager({
    serialNumbers = [],
    onChange,
}: {
    serialNumbers: string[];
    onChange: (newSerialNumbers: string[]) => void;
}) {
    const [inputValue, setInputValue] = useState("");

    const handleAdd = () => {
        const trimmed = inputValue.trim();
        if (!trimmed) return;
        if (!serialNumbers.includes(trimmed)) {
            onChange([...serialNumbers, trimmed]);
        }
        setInputValue("");
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleAdd();
        }
    };

    const handleRemove = (snToRemove: string) => {
        onChange(serialNumbers.filter((sn) => sn !== snToRemove));
    };

    return (
        <div className="space-y-4">
            <div className="flex gap-2">
                <Input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type serial number and press Enter..."
                    className="flex h-[38px] flex-1 rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 shadow-sm focus:outline-none focus:ring-1 focus:ring-gray-400 transition-colors"
                />
                <button
                    type="button"
                    onClick={handleAdd}
                    className="inline-flex h-[38px] items-center justify-center rounded bg-gray-100 border border-gray-300 px-4 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-200 focus:outline-none focus:ring-1 focus:ring-gray-400"
                >
                    Add
                </button>
            </div>

            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1">
                {serialNumbers.length === 0 && (
                    <span className="text-sm text-gray-400 italic">
                        No serial numbers added yet.
                    </span>
                )}
                {serialNumbers.map((sn) => (
                    <div
                        key={sn}
                        className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-md px-2.5 py-1.5 text-sm shadow-sm"
                    >
                        <span className="text-gray-700 font-medium">{sn}</span>
                        <button
                            type="button"
                            onClick={() => handleRemove(sn)}
                            className="text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded p-0.5 transition-colors focus:outline-none"
                            title="Remove serial number"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ─── component ────────────────────────────────────────────────────────────────

export default function InventoryOpeningStockPage() {
    const { projectId } = useProject();
    const { hasPermission } = usePermissions();

    const [searchParams] = useSearchParams();
    const skuId = searchParams.get("skuId");

    const [locations, setLocations] = useState<Location[]>([]);
    const [skus, setSkus] = useState<SKU[]>([]);
    const [loadingData, setLoadingData] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    const [expandedSkuId, setExpandedSkuId] = useState<string | null>(null);
    const [logs, setLogs] = useState<StockBalance[]>([]);
    const [loadingLogs, setLoadingLogs] = useState(false);

    const [drafts, setDrafts] = useState<DraftRow[]>([]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const defaultLocationId = useMemo(
        () => locations.find((l) => l.isDefault)?.id ?? locations[0]?.id ?? "",
        [locations],
    );

    const filteredSkus = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return skus;
        return skus.filter(
            (s) =>
                s.name.toLowerCase().includes(q) ||
                (s.code && s.code.toLowerCase().includes(q)),
        );
    }, [skus, searchTerm]);

    // load master data
    useEffect(() => {
        if (!projectId) return;
        const load = async () => {
            try {
                setLoadingData(true);
                const [locs, allSkus] = await Promise.all([
                    getLocations(projectId, {}),
                    skuId
                        ? [await getSKUById(projectId, skuId)]
                        : getAllSKUs(projectId, { manageStock: true }),
                ]);

                setLocations(locs);
                setSkus(allSkus);

                if (skuId) {
                    setExpandedSkuId(skuId);
                    await fetchLogs(skuId);
                }
            } catch (err) {
                setError(getApiError(err, "Failed to load data."));
            } finally {
                setLoadingData(false);
            }
        };
        void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projectId]);

    const fetchLogs = async (skuId: string) => {
        if (!projectId) return;
        setLoadingLogs(true);
        try {
            const data = await getOpeningStock(projectId, { skuId });
            const records =
                Array.isArray(data)
                    ? data
                    : (typeof data === "object" && data !== null && "data" in data && Array.isArray((data as { data: unknown }).data)
                        ? (data as { data: StockBalance[] }).data
                        : []);
            setLogs(records);
        } catch (err) {
            setError(getApiError(err, "Failed to load records."));
            setLogs([]);
        } finally {
            setLoadingLogs(false);
        }
    };

    const toggleSku = async (skuId: string) => {
        if (expandedSkuId === skuId) {
            setExpandedSkuId(null);
            return;
        }
        setExpandedSkuId(skuId);
        setDrafts([]);
        setError(null);
        await fetchLogs(skuId);
    };

    const newDraft = (): DraftRow => ({
        id: crypto.randomUUID?.() ?? `${Date.now()}`,
        locationId: defaultLocationId,
        quantity: "",
        rate: "",
        batchNumber: "",
        expiryDate: "",
        serialNumbers: [],
    });

    const updateDraft = <K extends keyof DraftRow>(id: string, key: K, value: DraftRow[K]) =>
        setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, [key]: value } : d)));

    const removeDraft = (id: string) => setDrafts((prev) => prev.filter((d) => d.id !== id));

    const handleSave = async () => {
        if (!projectId || !expandedSkuId) return;
        if (!hasPermission("MANAGE_INVENTORY")) {
            setError("You do not have permission to create opening stock.");
            return;
        }

        const activeSku = skus.find((s) => s.id === expandedSkuId);
        if (!activeSku) return;

        const valid = drafts.filter(
            (d) =>
                d.locationId &&
                toPositiveInteger(d.quantity) > 0 &&
                toNonNegativeNumber(d.rate) !== undefined,
        );

        if (!valid.length) {
            setError("No valid rows. Quantity must be > 0 and Rate must be set.");
            return;
        }

        // Strict Batch & Serial Validation
        for (const draft of valid) {
            const qty = toPositiveInteger(draft.quantity);
            const locName = locations.find((l) => l.id === draft.locationId)?.name || "Unknown";

            if (activeSku.hasBatches && (!draft.batchNumber || draft.batchNumber.trim() === "")) {
                setError(`A Batch Number is required for the entry at location: ${locName}`);
                return;
            }

            if (activeSku.hasInstances) {
                const serialCount = draft.serialNumbers?.length || 0;
                if (serialCount !== qty) {
                    setError(
                        `Serial numbers mismatch at ${locName}. You entered ${serialCount}, but the quantity is ${qty}.`,
                    );
                    return;
                }
            }
        }

        try {
            setSaving(true);
            setError(null);
            await Promise.all(
                valid.map((d) =>
                    createOpeningStock(projectId, {
                        skuId: expandedSkuId,
                        locationId: d.locationId,
                        quantity: toPositiveInteger(d.quantity),
                        rate: toNonNegativeNumber(d.rate) as number,
                        description: null,
                        ...(d.batchNumber ? { batchNumber: d.batchNumber } : {}),
                        ...(d.expiryDate ? { expiryDate: new Date(d.expiryDate) } : {}),
                        ...(d.serialNumbers.length ? { serialNumbers: d.serialNumbers } : {}),
                    }),
                ),
            );
            await fetchLogs(expandedSkuId);
            setDrafts([]);
        } catch (err) {
            setError(getApiError(err, "Failed to save opening stock."));
        } finally {
            setSaving(false);
        }
    };

    const activeSku = skus.find((s) => s.id === expandedSkuId);

    return (
        <section className="space-y-4">
            {/* ── Main card ── */}
            <div className="rounded border border-slate-200 bg-white shadow-sm overflow-hidden">
                {/* Search bar */}
                <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2">
                    <Search className="h-4 w-4 shrink-0 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search product or SKU code..."
                        className="flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm("")}
                            className="text-slate-400 hover:text-slate-600"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                {/* Column header */}
                <div className="grid grid-cols-12 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <div className="col-span-5">Product / SKU</div>
                    <div className="col-span-3">Category</div>
                    <div className="col-span-2">Tracking</div>
                    <div className="col-span-2 text-right">Records</div>
                </div>

                {/* Body */}
                {loadingData ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-400">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Loading products…
                    </div>
                ) : filteredSkus.length === 0 ? (
                    <p className="py-16 text-center text-sm text-slate-400">
                        {searchTerm ? "No products match your search." : "No managed-stock products found."}
                    </p>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {filteredSkus.map((sku) => {
                            const isOpen = expandedSkuId === sku.id;

                            return (
                                <div key={sku.id}>
                                    {/* ── collapsed row ── */}
                                    <button
                                        onClick={() => void toggleSku(sku.id)}
                                        className={`grid w-full grid-cols-12 items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 ${isOpen ? "bg-slate-50" : ""}`}
                                    >
                                        <div className="col-span-5 flex items-center gap-2 min-w-0">
                                            {isOpen ? (
                                                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                            ) : (
                                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                            )}
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-slate-800">
                                                    {sku.name}
                                                </p>
                                                {sku.code && (
                                                    <p className="font-mono text-xs text-slate-400">
                                                        {sku.code}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="col-span-3 text-sm text-slate-500 truncate">
                                            {sku.product?.category?.name ?? "—"}
                                        </div>

                                        <div className="col-span-2 flex flex-wrap gap-1">
                                            {sku.hasBatches && (
                                                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                                                    Batches
                                                </span>
                                            )}
                                            {sku.hasInstances && (
                                                <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700">
                                                    Serials
                                                </span>
                                            )}
                                            {!sku.hasBatches && !sku.hasInstances && (
                                                <span className="text-xs text-slate-300">—</span>
                                            )}
                                        </div>

                                        <div className="col-span-2 text-right text-sm text-slate-400">
                                            {isOpen ? (
                                                <span className="font-medium text-slate-600">
                                                    {logs.length}
                                                </span>
                                            ) : (
                                                "—"
                                            )}
                                        </div>
                                    </button>

                                    {/* ── expanded panel ── */}
                                    {isOpen && (
                                        <div className="border-t border-slate-100 bg-slate-50/40 px-6 py-5 space-y-4">
                                            {/* error */}
                                            {error && (
                                                <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                                                    {error}
                                                </div>
                                            )}

                                            {/* saved records */}
                                            {loadingLogs ? (
                                                <div className="flex items-center gap-2 text-sm text-slate-400">
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                    Loading records…
                                                </div>
                                            ) : logs.length > 0 ? (
                                                <div className="rounded-md border border-slate-200 overflow-hidden">
                                                    <table className="w-full text-sm">
                                                        <thead>
                                                            <tr className="border-b border-slate-200 bg-white text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                                                <th className="px-4 py-2.5 text-left">Location</th>
                                                                <th className="px-4 py-2.5 text-right">Qty</th>
                                                                <th className="px-4 py-2.5 text-right">Rate</th>
                                                                <th className="px-4 py-2.5 text-right">Amount</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-100 bg-white">
                                                            {logs.map((log) => {
                                                                const loc = locations.find(
                                                                    (l) => l.id === log.locationId,
                                                                );
                                                                return (
                                                                    <tr key={log.id} className="text-slate-600">
                                                                        <td className="px-4 py-2.5">
                                                                            {loc?.name ?? "Unknown"}
                                                                        </td>
                                                                        <td className="px-4 py-2.5 text-right tabular-nums">
                                                                            {log.quantity}
                                                                        </td>
                                                                        <td className="px-4 py-2.5 text-right tabular-nums">
                                                                            {fmtAmount(log.unitCost ?? 0)}
                                                                        </td>
                                                                        <td className="px-4 py-2.5 text-right font-medium text-slate-800 tabular-nums">
                                                                            {fmtAmount(
                                                                                (log.quantity ?? 0) *
                                                                                (log.unitCost ?? 0),
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            ) : drafts.length === 0 ? (
                                                <p className="text-sm text-slate-400 italic">
                                                    No records yet. Click "Add Row" to get started.
                                                </p>
                                            ) : null}

                                            {/* draft rows — table ensures header & input columns always align */}
                                            {drafts.length > 0 && (
                                                <div className="overflow-x-auto rounded-md border border-slate-200">
                                                    <table className="w-full text-sm">
                                                        <thead>
                                                            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                                                <th className="px-3 py-2.5 text-left w-full">Location</th>
                                                                <th className="px-3 py-2.5 text-left whitespace-nowrap" style={{ minWidth: 110 }}>Quantity</th>
                                                                <th className="px-3 py-2.5 text-left whitespace-nowrap" style={{ minWidth: 110 }}>Rate</th>
                                                                {activeSku?.hasBatches && (
                                                                    <>
                                                                        <th className="px-3 py-2.5 text-left whitespace-nowrap" style={{ minWidth: 150 }}>Batch #</th>
                                                                        <th className="px-3 py-2.5 text-left whitespace-nowrap" style={{ minWidth: 145 }}>Expiry Date</th>
                                                                    </>
                                                                )}
                                                                {activeSku?.hasInstances && (
                                                                    <th className="px-3 py-2.5 text-left whitespace-nowrap" style={{ minWidth: 120 }}>Serials</th>
                                                                )}
                                                                <th className="px-3 py-2.5 w-9" />
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-100 bg-white">
                                                            {drafts.map((draft) => {
                                                                const qty = toPositiveInteger(draft.quantity);
                                                                const serialCount = draft.serialNumbers?.length || 0;
                                                                const isSerialValid = serialCount === qty && qty > 0;

                                                                return (
                                                                    <tr key={draft.id}>
                                                                        {/* location */}
                                                                        <td className="px-3 py-2">
                                                                            <select
                                                                                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 shadow-sm focus:outline-none focus:ring-1 focus:ring-slate-400"
                                                                                value={draft.locationId}
                                                                                onChange={(e) =>
                                                                                    updateDraft(draft.id, "locationId", e.target.value)
                                                                                }
                                                                            >
                                                                                <option value="" disabled>Select location…</option>
                                                                                {locations.map((loc) => (
                                                                                    <option key={loc.id} value={loc.id}>{loc.name}</option>
                                                                                ))}
                                                                            </select>
                                                                        </td>

                                                                        {/* quantity */}
                                                                        <td className="px-3 py-2">
                                                                            <Input
                                                                                type="number"
                                                                                min={0}
                                                                                placeholder="0"
                                                                                value={draft.quantity}
                                                                                onChange={(e) => updateDraft(draft.id, "quantity", e.target.value)}
                                                                                className="h-9 text-sm"
                                                                            />
                                                                        </td>

                                                                        {/* rate */}
                                                                        <td className="px-3 py-2">
                                                                            <Input
                                                                                type="number"
                                                                                min={0}
                                                                                step="0.01"
                                                                                placeholder="0.00"
                                                                                value={draft.rate}
                                                                                onChange={(e) => updateDraft(draft.id, "rate", e.target.value)}
                                                                                className="h-9 text-sm"
                                                                            />
                                                                        </td>

                                                                        {/* batch fields */}
                                                                        {activeSku?.hasBatches && (
                                                                            <>
                                                                                <td className="px-3 py-2">
                                                                                    <Input
                                                                                        placeholder="e.g. BATCH-001"
                                                                                        value={draft.batchNumber}
                                                                                        onChange={(e) => updateDraft(draft.id, "batchNumber", e.target.value)}
                                                                                        className="h-9 text-sm font-mono"
                                                                                    />
                                                                                </td>
                                                                                <td className="px-3 py-2">
                                                                                    <DateInput
                                                                                        value={draft.expiryDate || ""}
                                                                                        onChange={(date) =>
                                                                                            updateDraft(draft.id, "expiryDate", date)
                                                                                        }
                                                                                        placeholder="YYYY-MM-DD"
                                                                                        className="h-9 text-sm"
                                                                                    />
                                                                                </td>
                                                                            </>
                                                                        )}

                                                                        {/* serial numbers */}
                                                                        {activeSku?.hasInstances && (
                                                                            <td className="px-3 py-2">
                                                                                <Dialog>
                                                                                    <DialogTrigger asChild>
                                                                                        <Button
                                                                                            variant="outline"
                                                                                            size="sm"
                                                                                            className={`h-9 w-full justify-between font-normal ${qty === 0
                                                                                                ? "opacity-50 cursor-not-allowed"
                                                                                                : isSerialValid
                                                                                                    ? "border-emerald-300 text-emerald-700"
                                                                                                    : ""
                                                                                                }`}
                                                                                            disabled={qty === 0}
                                                                                        >
                                                                                            <span className="text-slate-500">Serials</span>
                                                                                            <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                                                                                                {draft.serialNumbers.length}
                                                                                            </span>
                                                                                        </Button>
                                                                                    </DialogTrigger>
                                                                                    <DialogContent className="max-w-md">
                                                                                        <DialogHeader>
                                                                                            <DialogTitle>
                                                                                                Serial Numbers for {qty} unit(s)
                                                                                            </DialogTitle>
                                                                                        </DialogHeader>
                                                                                        <div className="flex justify-between items-center text-sm text-gray-500">
                                                                                            <p>Enter and log each serial number.</p>
                                                                                            <span
                                                                                                className={`font-bold ${isSerialValid ? "text-emerald-600" : "text-rose-600"}`}
                                                                                            >
                                                                                                {serialCount} / {qty} Logged
                                                                                            </span>
                                                                                        </div>
                                                                                        <SerialNumberManager
                                                                                            serialNumbers={draft.serialNumbers || []}
                                                                                            onChange={(newSerialNumbers) =>
                                                                                                updateDraft(
                                                                                                    draft.id,
                                                                                                    "serialNumbers",
                                                                                                    newSerialNumbers,
                                                                                                )
                                                                                            }
                                                                                        />
                                                                                        <div className="flex justify-end gap-2 pt-2">
                                                                                            <DialogClose asChild>
                                                                                                <Button variant="outline" size="sm">Done</Button>
                                                                                            </DialogClose>
                                                                                        </div>
                                                                                    </DialogContent>
                                                                                </Dialog>
                                                                            </td>
                                                                        )}

                                                                        {/* remove */}
                                                                        <td className="px-3 py-2">
                                                                            <button
                                                                                onClick={() => removeDraft(draft.id)}
                                                                                className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-red-50 hover:text-red-500"
                                                                            >
                                                                                <X className="h-4 w-4" />
                                                                            </button>
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}

                                            {/* actions */}
                                            <div className="flex items-center gap-3 border-t border-slate-200 pt-4">
                                                <Button
                                                    size="sm"
                                                    disabled={saving || drafts.length === 0}
                                                    onClick={() => void handleSave()}
                                                >
                                                    {saving && (
                                                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                                                    )}
                                                    {saving ? "Saving…" : "Save Changes"}
                                                </Button>

                                                <button
                                                    onClick={() =>
                                                        setDrafts((prev) => [...prev, newDraft()])
                                                    }
                                                    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
                                                >
                                                    <Plus className="h-4 w-4" />
                                                    Add Row
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* footer count */}
                {!loadingData && (
                    <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5">
                        <p className="text-xs text-slate-400">
                            {filteredSkus.length} of {skus.length} SKU
                            {skus.length !== 1 ? "s" : ""}
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}
