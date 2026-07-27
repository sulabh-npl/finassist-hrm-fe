import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { EnumBadge } from "@/components/modules/enum-badge";
import { Button } from "@/components/ui/button";
import { SimpleTable } from "@/components/modules/simple-table";
import { type ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import { useProject } from "@/providers/project-provider";
import type { UnitOfMeasure } from "@/types/inventory";
import { getUnits, type ListUnitsInput, type UnitOfMeasureTypeValue } from "./api";
import { UnitDialog } from "./unit-dialog";
import { usePermissions } from "@/hooks/use-permissions";
import ListLayout from "@/layouts/ListLayout";
import Filter from "@/components/forms/filter";
import { exportTable } from "@/utils/export";

const UNIT_TYPE_LABELS: Record<UnitOfMeasureTypeValue, string> = {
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

export default function InventoryUnitsPage() {
    const { projectId } = useProject();
    const navigate = useNavigate();
    const { hasPermission } = usePermissions();

    const [units, setUnits] = useState<UnitOfMeasure[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [type, setType] = useState<"" | UnitOfMeasureTypeValue>("");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedUnit, setSelectedUnit] = useState<UnitOfMeasure | undefined>(undefined);
    const basePath = `/dash/projects/${projectId}/inventory/units`;

    const fetchUnits = useCallback(async () => {
        if (!projectId) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const query: ListUnitsInput = {
                ...(type ? { type } : {}),
            };

            const response = await getUnits(projectId, query);
            setUnits(response);
        } catch (error: unknown) {
            setError(getErrorMessage(error, "Failed to fetch units"));
            setUnits([]);
        } finally {
            setLoading(false);
        }
    }, [projectId, type]);

    useEffect(() => {
        void fetchUnits();
    }, [fetchUnits]);

    const handleCreate = () => {
        setSelectedUnit(undefined);
        setDialogOpen(true);
    };

    const handleExport = () => {
        exportTable({
            dataType: "units",
            columns: [
                { header: "Name", value: (unit) => unit.name },
                { header: "Symbol", value: (unit) => unit.symbol },
                { header: "Type", value: (unit) => unit.type },
                { header: "Base Unit", value: (unit) => (unit.isBaseUnit ? "Yes" : "No") },
                {
                    header: "Conversion Factor",
                    value: (unit) => Number(unit.conversionFactor),
                },
                { header: "Description", value: (unit) => unit.description || "-" },
            ],
            rows: units,
        });
    };

    const handleEdit = useCallback((unit: UnitOfMeasure) => {
        setSelectedUnit(unit);
        setDialogOpen(true);
    }, []);

    const columns = useMemo<ColumnDef<UnitOfMeasure>[]>(
        () => [
            {
                accessorKey: "name",
                header: "Name",
                cell: ({ row }) => (
                    <Link
                        to={`${basePath}/${row.original.id}`}
                        className="font-medium text-slate-900 underline-offset-2 hover:underline"
                    >
                        {row.original.name}
                    </Link>
                ),
            },
            {
                accessorKey: "symbol",
                header: "Symbol",
            },
            {
                accessorKey: "type",
                header: "Type",
                enableSorting: false,
                cell: ({ row }) => <EnumBadge type="UnitType" value={row.original.type} />,
            },
            {
                accessorKey: "isBaseUnit",
                header: "Base Unit",
                enableSorting: false,
                cell: ({ row }) => <EnumBadge type="Boolean" value={row.original.isBaseUnit} />,
            },
            {
                accessorKey: "conversionFactor",
                header: "Conversion Factor",
                cell: ({ row }) => Number(row.original.conversionFactor).toString(),
            },
            {
                accessorKey: "description",
                header: "Description",
                cell: ({ row }) => row.original.description || "-",
            },
            {
                id: "actions",
                header: "Actions",
                enableSorting: false,
                meta: {
                    className: "text-right",
                    headerClassName: "text-right",
                },
                cell: ({ row }) =>
                    hasPermission("MANAGE_UNITS") ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={(event) => {
                                event.stopPropagation();
                                handleEdit(row.original);
                            }}
                        >
                            Edit
                        </Button>
                    ) : null,
            },
        ],
        [basePath, handleEdit, hasPermission],
    );

    return (
        <ListLayout
            title="Units"
            subtitle="Review the units of measure configured for this project."
            onCreate={hasPermission("MANAGE_UNITS") ? handleCreate : undefined}
            createLabel="Add Unit"
            onExport={handleExport}
        >
            <UnitDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                unit={selectedUnit}
                onSuccess={() => {
                    void fetchUnits();
                }}
            />

            <Filter
                additionalFilters={[
                    {
                        key: "unitType",
                        title: "All types",
                        selectedValue: type,
                        options: [
                            { label: "All types", value: "" },
                            { label: "Count", value: "COUNT" },
                            { label: "Weight", value: "WEIGHT" },
                            { label: "Volume", value: "VOLUME" },
                            { label: "Length", value: "LENGTH" },
                            { label: "Area", value: "AREA" },
                        ],
                        onChange: (value) => setType((value || "") as "" | UnitOfMeasureTypeValue),
                    },
                ]}
                clearFilters={() => {
                    setType("");
                }}
                disabled={loading}
            />

            {error ? (
                <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            <SimpleTable
                data={units}
                columns={columns}
                loading={loading}
                sortingMode="client"
                emptyMessage={
                    type
                        ? `No ${UNIT_TYPE_LABELS[type].toLowerCase()} units found.`
                        : "No units found."
                }
                onRowClick={(unit) => navigate(`${basePath}/${unit.id}`)}
                rowClickable
            />
        </ListLayout>
    );
}
