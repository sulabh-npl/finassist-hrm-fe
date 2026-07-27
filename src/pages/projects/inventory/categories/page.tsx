import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { useQuerySync } from "@/hooks/use-query-sync";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SimpleTable } from "@/components/modules/simple-table";
import { useProject } from "@/providers/project-provider";
import type { ProductCategory } from "@/types/inventory";
import { getCategories, type ListCategoriesInput } from "../products/api";
import { CategoryDialog } from "./category-dialog";
import { CategoryRatesDialog } from "./category-rates-dialog";
import type { PaginationInfo } from "@/types/utils";
import PaginationFooter from "@/components/modules/pagination-footer";
import { exportTable, fetchAllPages } from "@/utils/export";
import { usePermissions } from "@/hooks/use-permissions";
import ListLayout from "@/layouts/ListLayout";
import Filter from "@/components/forms/filter";

const categoryQuerySchema = z.object({
    page: z.coerce.number().default(1),
    limit: z.coerce.number().default(10),
    search: z.string().default(""),
    add: z
        .string()
        .optional()
        .transform((v) => v === "true"),
});

type CategoryQuery = z.infer<typeof categoryQuerySchema>;

export default function InventoryCategoriesPage() {
    const { projectId } = useProject();
    const { params, stableParams, setParams, clearParams } = useQuerySync<CategoryQuery>({
        schema: categoryQuerySchema,
        defaults: {
            page: 1,
            limit: 10,
            search: "",
            add: false,
        },
    });
    const { hasPermission } = usePermissions();

    const [categories, setCategories] = useState<ProductCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [paginationInfo, setPaginationInfo] = useState<PaginationInfo>({
        page: stableParams.page,
        limit: stableParams.limit,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
    });

    const [selectedCategory, setSelectedCategory] = useState<ProductCategory | undefined>(
        undefined,
    );
    const dialogOpen = params.add || selectedCategory !== undefined;

    const [ratesDialogOpen, setRatesDialogOpen] = useState(false);
    const [selectedCategoryForRates, setSelectedCategoryForRates] = useState<
        ProductCategory | undefined
    >(undefined);

    const fetchCategories = async () => {
        if (!projectId) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const query: ListCategoriesInput = {
                page: stableParams.page,
                limit: stableParams.limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
            };

            const response = await getCategories(projectId, query);
            setCategories(response.data);
            setPaginationInfo((prev) => ({ ...prev, ...response.pagination }));
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to fetch categories");
            setCategories([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchCategories();
        }, 250);

        return () => clearTimeout(timer);
    }, [projectId, stableParams.page, stableParams.limit, stableParams.search]);

    const handleCreate = () => {
        setSelectedCategory(undefined);
        setParams({ add: true });
    };

    const handleEdit = (category: ProductCategory) => {
        setSelectedCategory(category);
    };

    const handleUpdateRates = (category: ProductCategory) => {
        setSelectedCategoryForRates(category);
        setRatesDialogOpen(true);
    };

    const handleDialogOpenChange = (open: boolean) => {
        if (!open) {
            if (params.add) {
                setParams({ add: false });
            }
            setSelectedCategory(undefined);
        }
    };

    const handleExportCsv = async () => {
        if (!projectId || exporting) {
            return;
        }
        try {
            setExporting(true);
            const baseQuery: ListCategoriesInput = {
                page: 1,
                limit: stableParams.limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
            };
            const exportCategories = await fetchAllPages(
                (query) => getCategories(projectId, query),
                baseQuery,
            );
            exportTable({
                dataType: "categories",
                columns: [
                    { header: "Name", value: (category) => category.name },
                    { header: "Description", value: (category) => category.description || "-" },
                    {
                        header: "No. of Products",
                        value: (category) => category._count?.products || 0,
                    },
                    {
                        header: "Tags",
                        value: (category) => (category.tags || []).join(", ") || "-",
                    },
                ],
                rows: exportCategories,
            });
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to export categories");
        } finally {
            setExporting(false);
        }
    };

    const columns = useMemo<ColumnDef<ProductCategory>[]>(
        () => [
            {
                accessorKey: "name",
                header: "Name",
                cell: ({ row }) => (
                    <span className="font-medium text-slate-900">{row.original.name}</span>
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
                accessorFn: (category) => category._count?.products || 0,
                id: "productsCount",
                header: "No. of Products",
            },
            {
                accessorKey: "tags",
                header: "Tags",
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex flex-wrap gap-1">
                        {(row.original.tags || []).length === 0 ? (
                            <span className="text-slate-500">-</span>
                        ) : (
                            (row.original.tags || []).map((tag) => (
                                <Badge variant="outline" key={`${row.original.id}-${tag}`}>
                                    {tag}
                                </Badge>
                            ))
                        )}
                    </div>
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
                    <div className="flex justify-end gap-2">
                        {hasPermission("MANAGE_CATEGORIES") && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleUpdateRates(row.original)}
                            >
                                Update Rates
                            </Button>
                        )}
                        {hasPermission("MANAGE_CATEGORIES") && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEdit(row.original)}
                            >
                                Edit
                            </Button>
                        )}
                    </div>
                ),
            },
        ],
        [handleEdit, handleUpdateRates, hasPermission],
    );

    return (
        <ListLayout
            title="Categories"
            subtitle="Manage product categories used in your inventory."
            onCreate={hasPermission("MANAGE_CATEGORIES") ? handleCreate : undefined}
            createLabel="Add Category"
            onExport={() => {
                void handleExportCsv();
            }}
            exportLabel={exporting ? "Exporting..." : "Export"}
            exportDisabled={loading || exporting || !projectId}
        >
            <CategoryDialog
                open={dialogOpen}
                onOpenChange={handleDialogOpenChange}
                category={selectedCategory}
                onSuccess={() => {
                    void fetchCategories();
                }}
            />

            <CategoryRatesDialog
                open={ratesDialogOpen}
                onOpenChange={setRatesDialogOpen}
                category={selectedCategoryForRates}
                projectId={projectId || ""}
                onSuccess={(updatedCategory) => {
                    setCategories((prev) =>
                        prev.map((cat) => (cat.id === updatedCategory.id ? updatedCategory : cat)),
                    );
                }}
            />

            <Filter
                searchQuery={params.search}
                onSearchQueryChange={(value) => {
                    setParams({ search: value || "", page: 1 });
                }}
                clearFilters={() => {
                    clearParams();
                }}
                disabled={loading || exporting}
            />

            {error ? (
                <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            <SimpleTable
                data={categories}
                columns={columns}
                loading={loading}
                sortingMode="client"
                emptyMessage="No categories found."
            />

            <PaginationFooter
                pagination={paginationInfo}
                onPageChange={(newPage) => setParams({ page: newPage })}
                onPageSizeChange={(newLimit) => setParams({ limit: newLimit, page: 1 })}
                entityName="categories"
            />
        </ListLayout>
    );
}
