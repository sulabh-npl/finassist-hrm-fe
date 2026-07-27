import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SimpleTable } from "@/components/modules/simple-table";
import { useProject } from "@/providers/project-provider";
import type { Location } from "@/types/inventory";
import { getLocations, type ListLocationsInput } from "./api";
import { LocationDialog } from "./location-dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { useQuerySync } from "@/hooks/use-query-sync";
import ListLayout from "@/layouts/ListLayout";
import Filter from "@/components/forms/filter";
import { exportTable } from "@/utils/export";

const locationQuerySchema = z.object({
    search: z.string().default(""),
    add: z
        .string()
        .optional()
        .transform((v) => v === "true"),
});

type LocationQuery = z.infer<typeof locationQuerySchema>;

export default function InventoryLocationsPage() {
    const { projectId } = useProject();
    const { hasPermission } = usePermissions();
    const { params, stableParams, setParams, clearParams } = useQuerySync<LocationQuery>({
        schema: locationQuerySchema,
        defaults: {
            search: "",
            add: false,
        },
    });

    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const dialogOpen = params.add;

    const basePath = `/dash/projects/${projectId}/inventory/locations`;

    const fetchLocations = async () => {
        if (!projectId) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const query: ListLocationsInput = {
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
            };

            const response = await getLocations(projectId, query);
            setLocations(response);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to fetch locations");
            setLocations([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchLocations();
        }, 250);

        return () => clearTimeout(timer);
    }, [projectId, stableParams.search]);

    const columns = useMemo<ColumnDef<Location>[]>(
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
                accessorKey: "code",
                header: "Code",
                cell: ({ row }) => row.original.code || "-",
            },
            {
                accessorKey: "description",
                header: "Description",
                cell: ({ row }) => row.original.description || "-",
            },
            {
                accessorKey: "isDefault",
                header: "Default",
                cell: ({ row }) => (
                    <Badge variant={row.original.isDefault ? "default" : "outline"}>
                        {row.original.isDefault ? "Yes" : "No"}
                    </Badge>
                ),
            },
            {
                id: "actions",
                header: "Actions",
                enableSorting: false,
                meta: {
                    className: "text-right",
                    headerClassName: "text-right",
                },
                cell: ({ row }) => (
                    <Button variant="ghost" size="sm" asChild>
                        <Link to={`${basePath}/${row.original.id}`}>View</Link>
                    </Button>
                ),
            },
        ],
        [basePath],
    );

    const handleExport = () => {
        exportTable({
            dataType: "locations",
            columns: [
                { header: "Name", value: (location) => location.name },
                { header: "Code", value: (location) => location.code || "-" },
                { header: "Description", value: (location) => location.description || "-" },
                { header: "Default", value: (location) => (location.isDefault ? "Yes" : "No") },
            ],
            rows: locations,
        });
    };

    return (
        <ListLayout
            title="Stock Locations"
            subtitle="Manage warehouses and stock storage locations."
            onCreate={
                hasPermission("MANAGE_INVENTORY")
                    ? () => {
                          setParams({ add: true });
                      }
                    : undefined
            }
            createLabel="Add Location"
            onExport={handleExport}
        >
            <LocationDialog
                open={dialogOpen}
                onOpenChange={(open) => {
                    setParams({ add: open });
                }}
                onSuccess={() => {
                    void fetchLocations();
                }}
            />

            <Filter
                searchQuery={params.search}
                onSearchQueryChange={(value) => {
                    setParams({ search: value || "" });
                }}
                clearFilters={() => {
                    clearParams();
                }}
                disabled={loading}
            />

            {error ? (
                <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            <SimpleTable
                data={locations}
                columns={columns}
                loading={loading}
                sortingMode="client"
                emptyMessage="No locations found."
            />
        </ListLayout>
    );
}
