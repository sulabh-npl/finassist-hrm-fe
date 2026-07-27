import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { useQuerySync } from "@/hooks/use-query-sync";
import { Button } from "@/components/ui/button";
import { SimpleTable } from "@/components/modules/simple-table";
import { useProject } from "@/providers/project-provider";
import type { BOM } from "@/types/production";
import { formatDateTime } from "@/utils/date";
import { getAllBOMs, deleteBOM } from "./api";
import PaginationFooter from "@/components/modules/pagination-footer";
import ListLayout from "@/layouts/ListLayout";
import Filter from "@/components/forms/filter";
import { Eye, Edit, Trash, PlayCircle } from "lucide-react";
import ViewBOMDialog from "./components/view-bom-dialog";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const bomQuerySchema = z.object({
    page: z.coerce.number().default(1),
    limit: z.coerce.number().default(20),
    search: z.string().default(""),
});

type BomQuery = z.infer<typeof bomQuerySchema>;

export default function BOMListPage() {
    const { projectId } = useProject();
    const navigate = useNavigate();

    const [boms, setBoms] = useState<BOM[]>([]);
    const [loading, setLoading] = useState(true);
    const [, setError] = useState<string | null>(null);

    const { params, stableParams, setParams, clearParams } = useQuerySync<BomQuery>({
        schema: bomQuerySchema,
        defaults: {
            page: 1,
            limit: 20,
            search: "",
        },
    });

    const { search } = params;
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const [viewBom, setViewBom] = useState<BOM | null>(null);
    const [deleteBomId, setDeleteBomId] = useState<string | null>(null);

    const basePath = `/dash/projects/${projectId}/inventory/bom`;

    const fetchBOMs = async () => {
        if (!projectId) return;
        try {
            setLoading(true);
            setError(null);
            const query = {
                page: stableParams.page,
                limit: stableParams.limit,
                ...(stableParams.search ? { search: stableParams.search } : {}),
            };
            const response = await getAllBOMs(projectId, query);
            setBoms(response.data);
            setTotal(response.pagination.total);
            setTotalPages(response.pagination.totalPages);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to fetch BOMs");
            setBoms([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchBOMs();
        }, 250);
        return () => clearTimeout(timer);
    }, [projectId, stableParams]);

    const handleDelete = async () => {
        if (!projectId || !deleteBomId) return;
        try {
            await deleteBOM(projectId, deleteBomId);
            toast.success("BOM deleted successfully");
            fetchBOMs();
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to delete BOM");
        } finally {
            setDeleteBomId(null);
        }
    };

    const columns: ColumnDef<BOM>[] = [
        {
            header: "Name",
            accessorKey: "name",
            cell: ({ row }) => (
                <div className="font-medium text-emerald-700">
                    {row.original.name}
                </div>
            ),
        },
        {
            header: "Description",
            accessorKey: "description",
            cell: ({ row }) => row.original.description || "—",
        },
        {
            header: "Notes",
            accessorKey: "notes",
            cell: ({ row }) => row.original.notes || "—",
        },
        {
            header: "Created At",
            accessorKey: "createdAt",
            cell: ({ row }) => formatDateTime(row.original.createdAt),
        },
        {
            id: "actions",
            cell: ({ row }) => {
                return (
                    <div className="flex items-center justify-end gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-500 hover:text-emerald-600"
                            onClick={() => navigate(`/dash/projects/${projectId}/inventory/production/new?bomId=${row.original.id}`)}
                            title="Create Production Order"
                        >
                            <PlayCircle className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-500 hover:text-emerald-600"
                            onClick={() => setViewBom(row.original)}
                            title="View BOM"
                        >
                            <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-500 hover:text-blue-600"
                            onClick={() => navigate(`${basePath}/${row.original.id}/edit`)}
                            title="Edit BOM"
                        >
                            <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-500 hover:text-red-600"
                            onClick={() => setDeleteBomId(row.original.id)}
                            title="Delete BOM"
                        >
                            <Trash className="h-4 w-4" />
                        </Button>
                    </div>
                );
            },
        },
    ];

    return (
        <ListLayout
            title="Bill of Materials (BOM)"
            subtitle="Manage bills of materials for production"
            // actions={
            //     <Button asChild>
            //         <Link to={`${basePath}/create`}>Create BOM</Link>
            //     </Button>
            // }
            onCreate={() => navigate(`${basePath}/create`)}
        >
            <div className="space-y-4">
                <Filter

                    searchQuery={search}
                    onSearchQueryChange={(value) => setParams({ search: value || "", page: 1 })}

                    clearFilters={clearParams}
                />

                <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                    <SimpleTable
                        columns={columns}
                        data={boms}
                        loading={loading}
                        emptyMessage="No bills of materials found."
                    />
                </div>

                <PaginationFooter
                    onPageChange={(page) => setParams({ page })}
                    onPageSizeChange={(limit) => setParams({ limit, page: 1 })}
                    pagination={{
                        page: params.page,
                        limit: params.limit,
                        total: total,
                        totalPages: totalPages,
                        hasNext: params.page < totalPages,
                        hasPrev: params.page > 1,
                    }}
                />
            </div>

            {viewBom && (
                <ViewBOMDialog
                    isOpen={!!viewBom}
                    setIsOpen={(open) => {
                        if (!open) setViewBom(null);
                    }}
                    bom={viewBom}
                />
            )}

            <AlertDialog open={!!deleteBomId} onOpenChange={(open) => !open && setDeleteBomId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete this BOM. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </ListLayout>
    );
}
