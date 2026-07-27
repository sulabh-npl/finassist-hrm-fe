import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Settings, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useProject } from "@/providers/project-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import SearchSelect from "@/components/modules/search-select";
import { getBOM, createBOM, updateBOM } from "./api";
import { getAllSKUs } from "../products/sku.api";
import type { SKU } from "@/types/inventory";

interface LineItem {
    id: string; // purely for frontend tracking unless editing
    skuId: string;
    description: string;
    quantity: string;
    rate: string;
    direction: "PRODUCE" | "CONSUME";
}

const EMPTY_LINE: LineItem = {
    id: "",
    skuId: "",
    description: "",
    quantity: "1",
    rate: "1",
    direction: "CONSUME"
};

export default function BOMCreatePage() {
    const { projectId } = useProject();
    const navigate = useNavigate();
    const { bomId } = useParams();
    const isEdit = !!bomId;

    const [skus, setSkus] = useState<SKU[]>([]);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [notes, setNotes] = useState("");
    const [lines, setLines] = useState<LineItem[]>([]);

    const listPath = `/dash/projects/${projectId}/inventory/bom`;

    useEffect(() => {
        if (!projectId) return;

        getAllSKUs(projectId).then(setSkus).catch(console.error);

        if (isEdit && bomId) {
            getBOM(projectId, bomId)
                .then((bom) => {
                    setName(bom.name);
                    setDescription(bom.description || "");
                    setNotes(bom.notes || "");
                    if (bom.planLines && bom.planLines.length > 0) {
                        setLines(bom.planLines.map(l => ({
                            id: l.id,
                            skuId: l.skuId,
                            description: l.description || "",
                            quantity: l.quantity.toString(),
                            rate: l.rate.toString(),
                            direction: l.direction,
                        })));
                    } else {
                        // set up defaults if empty
                        setLines([
                            { ...EMPTY_LINE, id: Math.random().toString(), direction: "PRODUCE" },
                            { ...EMPTY_LINE, id: Math.random().toString(), direction: "CONSUME" }
                        ]);
                    }
                })
                .catch((err) => {
                    toast.error("Failed to fetch BOM details");
                    console.error(err);
                })
                .finally(() => setLoading(false));
        } else {
            // initial empty lines
            setLines([
                { ...EMPTY_LINE, id: Math.random().toString(), direction: "PRODUCE" },
                { ...EMPTY_LINE, id: Math.random().toString(), direction: "CONSUME" }
            ]);
        }
    }, [projectId, isEdit, bomId]);

    const handleAddLine = (direction: "PRODUCE" | "CONSUME") => {
        setLines(prev => [
            ...prev,
            { id: Math.random().toString(), skuId: "", description: "", quantity: "1", rate: "1", direction }
        ]);
    };

    const updateLine = (id: string, field: keyof LineItem, value: string) => {
        setLines(prev => prev.map(l => l.id === id ? { ...l, [field]: value } : l));
    };

    const removeLine = (id: string) => {
        setLines(prev => prev.filter(l => l.id !== id));
    };

    const handleSubmit = async () => {
        if (!projectId) return;
        if (!name.trim()) {
            toast.error("BOM name is required");
            return;
        }

        const validLines = lines.filter(l => l.skuId && Number(l.quantity) > 0);
        if (validLines.length === 0) {
            toast.error("At least one valid plan line is required");
            return;
        }

        setSaving(true);
        try {
            const payload = {
                name,
                description,
                notes,
                planLines: validLines.map(l => ({
                    id: isEdit && !l.id.includes(".") ? l.id : undefined, // Keep ID if it's from backend
                    skuId: l.skuId,
                    quantity: Number(l.quantity),
                    rate: Number(l.rate) || 1,
                    description: l.description,
                    direction: l.direction,
                }))
            };

            if (isEdit && bomId) {
                await updateBOM(projectId, bomId, payload);
                toast.success("BOM updated successfully");
            } else {
                await createBOM(projectId, payload);
                toast.success("BOM created successfully");
            }

            navigate(listPath);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to save BOM");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    const consumeLines = lines.filter(l => l.direction === "CONSUME");
    const produceLines = lines.filter(l => l.direction === "PRODUCE");
    const lineCount = lines.filter((l) => l.skuId).length;

    return (
        <div className="text-slate-900 font-sans p-6 pb-20">
            <div className="space-y-4 max-w-7xl mx-auto">
                <header className="space-y-2">
                    <Link
                        to={listPath}
                        className="inline-flex items-center text-sm text-emerald-600 hover:text-emerald-700 transition-colors"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Bill of Materials
                    </Link>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                        {isEdit ? "Edit Bill of Materials" : "Create Bill of Materials"}
                    </h1>
                </header>

                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    <div className="space-y-6 lg:col-span-8 xl:col-span-8">
                        {/* General Information */}
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                            <div className="flex items-center gap-3 border-b border-emerald-100 bg-emerald-50/50 px-6 py-4">
                                <Settings className="h-5 w-5 text-emerald-600" />
                                <h2 className="text-base font-semibold text-emerald-950">General Information</h2>
                            </div>
                            <div className="p-6 space-y-6">
                                <div className="grid gap-6 md:grid-cols-2">
                                    <div className="space-y-2 md:col-span-2">
                                        <Label className="text-slate-700 font-medium">Name *</Label>
                                        <Input
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="e.g. Standard Pizza Base BOM"
                                            className="focus-visible:ring-emerald-500 transition-shadow"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 font-medium">Description</Label>
                                        <Textarea
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder="Brief description..."
                                            className="resize-none focus-visible:ring-emerald-500 transition-shadow min-h-[80px]"
                                            rows={3}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 font-medium">Notes</Label>
                                        <Textarea
                                            value={notes}
                                            onChange={(e) => setNotes(e.target.value)}
                                            placeholder="Additional internal notes..."
                                            className="resize-none focus-visible:ring-emerald-500 transition-shadow min-h-[80px]"
                                            rows={3}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Output Lines (Produce) */}
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                            <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50/50 px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <Plus className="h-5 w-5 text-emerald-600" />
                                    <h2 className="text-base font-semibold text-emerald-950">Output Lines (Produce)</h2>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleAddLine("PRODUCE")}
                                    className="bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50 gap-1.5 transition-colors"
                                >
                                    <Plus className="h-4 w-4" /> Add Line
                                </Button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div className="hidden px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-500 md:grid md:grid-cols-[minmax(0,1fr)_100px_50px] gap-3">
                                    <div>SKU Details</div>
                                    <div>Qty</div>
                                    <div className="text-center">Action</div>
                                </div>
                                <div className="space-y-3">
                                    {produceLines.map((line) => (
                                        <div
                                            key={line.id}
                                            className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:border-0 md:bg-transparent md:p-0 md:shadow-none md:grid-cols-[minmax(0,1fr)_100px_50px] md:items-start"
                                        >
                                            <div className="flex flex-col gap-2">
                                                <div className="py-0.5">
                                                    <SearchSelect
                                                        options={skus.map((s) => ({ value: s.id, label: s.name }))}
                                                        value={line.skuId}
                                                        onSelect={(val) => {
                                                            const sku = skus.find(s => s.id === val);
                                                            updateLine(line.id, "skuId", val);
                                                            if (sku?.buyingPrice) updateLine(line.id, "rate", sku.buyingPrice.toString());
                                                        }}
                                                        placeholder="Search SKU..."
                                                    />
                                                </div>
                                            </div>
                                            <Input
                                                type="number"
                                                min="0"
                                                step="any"
                                                placeholder="Qty"
                                                value={line.quantity}
                                                onChange={(e) => updateLine(line.id, "quantity", e.target.value)}
                                                className="h-10 focus-visible:ring-emerald-500 transition-shadow"
                                            />
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="w-full text-slate-400 hover:bg-red-50 hover:text-red-600 md:w-auto h-10 transition-colors"
                                                onClick={() => removeLine(line.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Input Lines (Consume) */}
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                            <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/50 px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <Plus className="h-5 w-5 text-amber-600" />
                                    <h2 className="text-base font-semibold text-amber-950">Input Lines (Consume)</h2>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleAddLine("CONSUME")}
                                    className="bg-white border-amber-200 text-amber-700 hover:bg-amber-50 gap-1.5 transition-colors"
                                >
                                    <Plus className="h-4 w-4" /> Add Line
                                </Button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div className="hidden px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-500 md:grid md:grid-cols-[minmax(0,1fr)_100px_50px] gap-3">
                                    <div>SKU Details</div>
                                    <div>Qty</div>
                                    <div className="text-center">Action</div>
                                </div>
                                <div className="space-y-3">
                                    {consumeLines.map((line) => (
                                        <div
                                            key={line.id}
                                            className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:border-0 md:bg-transparent md:p-0 md:shadow-none md:grid-cols-[minmax(0,1fr)_100px_50px] md:items-start"
                                        >
                                            <div className="flex flex-col gap-2">
                                                <div className="py-0.5">
                                                    <SearchSelect
                                                        options={skus.map((s) => ({ value: s.id, label: s.name }))}
                                                        value={line.skuId}
                                                        onSelect={(val) => {
                                                            const sku = skus.find(s => s.id === val);
                                                            updateLine(line.id, "skuId", val);
                                                            if (sku?.buyingPrice) updateLine(line.id, "rate", sku.buyingPrice.toString());
                                                        }}
                                                        placeholder="Search SKU..."
                                                    />
                                                </div>
                                            </div>
                                            <Input
                                                type="number"
                                                min="0"
                                                step="any"
                                                placeholder="Qty"
                                                value={line.quantity}
                                                onChange={(e) => updateLine(line.id, "quantity", e.target.value)}
                                                className="h-10 focus-visible:ring-emerald-500 transition-shadow"
                                            />
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="w-full text-slate-400 hover:bg-red-50 hover:text-red-600 md:w-auto h-10 transition-colors"
                                                onClick={() => removeLine(line.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                    </div>

                    <div className="lg:col-span-4 xl:col-span-4 sticky top-6">
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                            <div className="bg-emerald-900 rounded-t-xl px-6 py-4 flex items-center gap-3 text-white">
                                <Settings className="h-5 w-5 text-emerald-100" />
                                <h2 className="text-base font-medium">Summary</h2>
                            </div>
                            <div className="p-6 space-y-6">
                                <div className="space-y-4 text-sm">
                                    <div className="flex items-center justify-between text-slate-600">
                                        <span>Total Lines</span>
                                        <span className="font-medium text-slate-900">{lineCount}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-slate-600">
                                        <span>Status</span>
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200">
                                            {isEdit ? "Editing" : "Draft"}
                                        </span>
                                    </div>
                                </div>
                                <div className="space-y-3 pt-2">
                                    <Button
                                        onClick={handleSubmit}
                                        disabled={saving}
                                        className="w-full bg-emerald-700 text-white hover:bg-emerald-800 h-11 text-sm font-medium rounded-md shadow-sm transition-colors"
                                    >
                                        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (isEdit ? "Update BOM" : "Create BOM")}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        asChild
                                        className="w-full h-11 text-sm font-medium text-slate-700 border-slate-200 hover:bg-slate-50 transition-colors"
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
