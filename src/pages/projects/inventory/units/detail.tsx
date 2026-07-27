import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Edit2, Info, Ruler } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useProject } from "@/providers/project-provider";
import type { UnitOfMeasure, UnitOfMeasureType } from "@/types/inventory";
import { getUnitById } from "./api";
import { UnitDialog } from "./unit-dialog";
import { usePermissions } from "@/hooks/use-permissions";

const UNIT_TYPE_LABELS: Record<UnitOfMeasureType, string> = {
    COUNT: "Count",
    WEIGHT: "Weight",
    VOLUME: "Volume",
    LENGTH: "Length",
    AREA: "Area",
};

const getErrorMessage = (error: unknown, fallback: string) => {
    if (
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof error.response === "object" &&
        error.response !== null &&
        "data" in error.response &&
        typeof error.response.data === "object" &&
        error.response.data !== null &&
        "message" in error.response.data &&
        typeof error.response.data.message === "string"
    ) {
        return error.response.data.message;
    }

    return fallback;
};

const DetailItem = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex flex-col justify-between py-2 sm:flex-row sm:items-center">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span className="text-sm font-medium text-slate-900 sm:text-right">{value || "-"}</span>
    </div>
);

export default function InventoryUnitDetailPage() {
    const { projectId } = useProject();
    const { unitId } = useParams();
    const { hasPermission } = usePermissions();

    const [unit, setUnit] = useState<UnitOfMeasure | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [editOpen, setEditOpen] = useState(false);

    const listPath = `/dash/projects/${projectId}/inventory/units`;

    const fetchUnit = useCallback(async () => {
        if (!projectId || !unitId) {
            return;
        }

        try {
            setLoading(true);
            setError(null);
            const data = await getUnitById(projectId, unitId);
            setUnit(data);
        } catch (error: unknown) {
            setError(getErrorMessage(error, "Failed to fetch unit details."));
            setUnit(null);
        } finally {
            setLoading(false);
        }
    }, [projectId, unitId]);

    useEffect(() => {
        void fetchUnit();
    }, [fetchUnit]);

    return (
        <section className=" space-y-6 pb-12">
            <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <Ruler className="h-4 w-4" />
                        Inventory Module
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {unit?.name || "Unit Details"}
                    </h1>
                </div>
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="sm" asChild>
                        <Link to={listPath} className="flex items-center gap-2">
                            <ArrowLeft className="h-4 w-4" />
                            Back
                        </Link>
                    </Button>
                    {hasPermission("MANAGE_UNITS") && (
                        <Button
                            size="sm"
                            onClick={() => setEditOpen(true)}
                            disabled={!unit || loading}
                            className="flex items-center gap-2"
                        >
                            <Edit2 className="h-4 w-4" />
                            Edit Unit
                        </Button>
                    )}
                </div>
            </header>

            {unit && (
                <UnitDialog
                    open={editOpen}
                    onOpenChange={setEditOpen}
                    unit={unit}
                    onSuccess={(nextUnit) => {
                        setUnit(nextUnit);
                        setEditOpen(false);
                    }}
                />
            )}

            {error && (
                <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
                    <AlertCircle className="h-5 w-5 flex-shrink-0" />
                    <p className="text-sm font-medium">{error}</p>
                </div>
            )}

            {!loading && !error && !unit && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-20 text-slate-500">
                    <Ruler className="mb-4 h-10 w-10 text-slate-400" />
                    <p className="text-sm font-medium">Unit not found.</p>
                </div>
            )}

            {loading && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="h-64 rounded-xl bg-slate-100 animate-pulse lg:col-span-2" />
                    <div className="h-64 rounded-xl bg-slate-100 animate-pulse" />
                </div>
            )}

            {!loading && !error && unit && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                            <div className="border-b border-slate-100 px-6 py-4">
                                <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                                    <Info className="h-5 w-5 text-slate-400" />
                                    Unit Information
                                </h2>
                            </div>

                            <div className="p-6">
                                <div className="mb-6">
                                    <h3 className="mb-2 text-sm font-medium text-slate-500">
                                        Description
                                    </h3>
                                    <p className="whitespace-pre-wrap rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
                                        {unit.description || "No description provided."}
                                    </p>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                            Symbol
                                        </p>
                                        <p className="mt-2 text-lg font-semibold text-slate-900">
                                            {unit.symbol}
                                        </p>
                                    </div>

                                    <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                            Conversion Factor
                                        </p>
                                        <p className="mt-2 text-lg font-semibold text-slate-900">
                                            {Number(unit.conversionFactor).toString()}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div>
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                            <div className="border-b border-slate-100 px-6 py-4">
                                <h2 className="text-base font-semibold text-slate-900">
                                    Configuration
                                </h2>
                            </div>
                            <div className="px-6 flex flex-col divide-y divide-slate-50">
                                <DetailItem
                                    label="Type"
                                    value={
                                        <Badge variant="outline">
                                            {UNIT_TYPE_LABELS[unit.type]}
                                        </Badge>
                                    }
                                />
                                <DetailItem
                                    label="Default Unit"
                                    value={
                                        <Badge variant={unit.isDefault ? "default" : "outline"}>
                                            {unit.isDefault ? "Yes" : "No"}
                                        </Badge>
                                    }
                                />
                                <DetailItem
                                    label="Base Unit"
                                    value={
                                        <Badge variant={unit.isBaseUnit ? "default" : "outline"}>
                                            {unit.isBaseUnit ? "Yes" : "No"}
                                        </Badge>
                                    }
                                />
                                <DetailItem label="Unit ID" value={unit.id} />
                                <DetailItem
                                    label="Created"
                                    value={new Date(unit.createdAt).toLocaleString()}
                                />
                                <DetailItem
                                    label="Updated"
                                    value={new Date(unit.updatedAt).toLocaleString()}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
