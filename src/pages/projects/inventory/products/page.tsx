import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { EnumBadge } from "@/components/modules/enum-badge";
import { Button } from "@/components/ui/button";
import { SimpleTable } from "@/components/modules/simple-table";
import { useProject } from "@/providers/project-provider";
import type { Product, ProductCategory } from "@/types/inventory";
import { getAllCategories, getProducts, type ListProductsInput } from "./api";
import { useQuerySync } from "@/hooks/use-query-sync";
import type { PaginationInfo } from "@/types/utils";
import PaginationFooter from "@/components/modules/pagination-footer";
import { exportTable, fetchAllPages } from "@/utils/export";
import { QuickAddProduct } from "./components/quick-add-product";
import { usePermissions } from "@/hooks/use-permissions";
import ListLayout from "@/layouts/ListLayout";
import Filter from "@/components/forms/filter";

const productQuerySchema = z.object({
    page: z.coerce.number().default(1),
    limit: z.coerce.number().default(10),
    search: z.string().default(""),
    categoryId: z.string().default(""),
    isActive: z.string().default("true"),
});

type ProductQuery = z.infer<typeof productQuerySchema>;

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

export default function InventoryProductsPage() {
    const { projectId } = useProject();
    const { hasPermission } = usePermissions();

    const { params, stableParams, setParams, clearParams } = useQuerySync<ProductQuery>({
        schema: productQuerySchema,
        defaults: {
            page: 1,
            limit: 10,
            search: "",
            categoryId: "",
            isActive: "true",
        },
    });
    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<ProductCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // This state only stores the metadata from the server response
    const [paginationInfo, setPaginationInfo] = useState<PaginationInfo>({
        page: stableParams.page,
        limit: stableParams.limit,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
    });
    const basePath = `/dash/projects/${projectId}/inventory/products`;

    const navigate = useNavigate();

    const fetchProducts = useCallback(async () => {
        if (!projectId) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const query: ListProductsInput = {
                page: stableParams.page,
                limit: stableParams.limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
                ...(stableParams.categoryId ? { categoryId: stableParams.categoryId } : {}),
                ...(stableParams.isActive ? { isActive: stableParams.isActive === "true" } : {}),
            };

            const [productsResponse, allCategories] = await Promise.all([
                getProducts(projectId, query),
                getAllCategories(projectId),
            ]);

            setProducts(productsResponse.data);
            setPaginationInfo(productsResponse.pagination);
            setCategories(allCategories);
        } catch (error: unknown) {
            setError(getErrorMessage(error, "Failed to fetch products"));
            setProducts([]);
        } finally {
            setLoading(false);
        }
    }, [projectId, stableParams]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchProducts();
        }, 250);

        return () => clearTimeout(timer);
    }, [fetchProducts]);

    const handleExportCsv = async () => {
        if (!projectId || exporting) {
            return;
        }
        try {
            setExporting(true);
            const baseQuery: ListProductsInput = {
                page: 1,
                limit: stableParams.limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
                ...(stableParams.categoryId ? { categoryId: stableParams.categoryId } : {}),
                ...(stableParams.isActive ? { isActive: stableParams.isActive === "true" } : {}),
            };
            const exportProducts = await fetchAllPages(
                (query) => getProducts(projectId, query),
                baseQuery,
            );
            exportTable({
                dataType: "products",
                columns: [
                    { header: "Name", value: (product) => product.name },
                    { header: "Code", value: (product) => product.code || "-" },
                    {
                        header: "Unit",
                        value: (product) =>
                            product.unitOfMeasure
                                ? `${product.unitOfMeasure.name} (${product.unitOfMeasure.symbol})`
                                : "-",
                    },
                    {
                        header: "Status",
                        value: (product) => (product.isActive ? "Active" : "Inactive"),
                    },
                    {
                        header: "Category",
                        value: (product) =>
                            categories.find((cat) => cat.id === product.categoryId)?.name || "-",
                    },
                ],
                rows: exportProducts,
            });
        } catch (error: unknown) {
            setError(getErrorMessage(error, "Failed to export products"));
        } finally {
            setExporting(false);
        }
    };

    const columns = useMemo<ColumnDef<Product>[]>(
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
                id: "unit",
                header: "Unit",
                accessorFn: (product) =>
                    product.unitOfMeasure
                        ? `${product.unitOfMeasure.name} (${product.unitOfMeasure.symbol})`
                        : "-",
            },
            {
                accessorKey: "isActive",
                header: "Status",
                enableSorting: false,
                cell: ({ row }) => <EnumBadge type="Boolean" value={row.original.isActive} />,
            },
            {
                id: "category",
                header: "Category",
                accessorFn: (product) =>
                    categories.find((category) => category.id === product.categoryId)?.name || "-",
                cell: ({ row }) => {
                    const category = categories.find((item) => item.id === row.original.categoryId);

                    return (
                        <button
                            className="underline-offset-2 hover:underline"
                            onClick={() => {
                                setParams({
                                    categoryId: category?.id || "",
                                    page: 1,
                                });
                            }}
                        >
                            {category?.name || "-"}
                        </button>
                    );
                },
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
                    <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                            <Link to={`${basePath}/${row.original.id}`}>View</Link>
                        </Button>
                    </div>
                ),
            },
        ],
        [basePath, categories, setParams],
    );

    return (
        <ListLayout
            title="Products"
            subtitle="Browse and maintain inventory product records."
            onCreate={hasPermission("MANAGE_PRODUCTS") ? () => navigate(`${basePath}/new`) : undefined}
            createLabel="Add Product"
            onExport={() => {
                void handleExportCsv();
            }}
            exportLabel={exporting ? "Exporting..." : "Export"}
            exportDisabled={loading || exporting || !projectId}
            extraActions={
                hasPermission("MANAGE_PRODUCTS") ? (
                    <Button
                        variant="outline"
                        className="flex-1 sm:flex-none h-9 px-5 rounded border-gray-300 text-gray-700 bg-white hover:bg-gray-50 hover:text-gray-900 transition-all duration-200 flex items-center justify-center gap-2 font-medium"
                        onClick={() => setIsQuickAddOpen(true)}
                    >
                        Quick Add
                    </Button>
                ) : null
            }
        >
            <QuickAddProduct
                isOpen={isQuickAddOpen}
                setIsOpen={setIsQuickAddOpen}
                onSuccess={(product) => {
                    setProducts((prev) => [product, ...prev]);
                }}
                categories={categories}
            />

            <Filter
                searchQuery={params.search}
                onSearchQueryChange={(value) => {
                    setParams({ search: value || "", page: 1 });
                }}
                additionalFilters={[
                    {
                        key: "categoryId",
                        title: "Filter by category",
                        selectedValue: params.categoryId,
                        options: [
                            { label: "All categories", value: "" },
                            ...categories.map((cat) => ({ label: cat.name, value: cat.id })),
                        ],
                        onChange: (value) => {
                            setParams({ categoryId: value || "", page: 1 });
                        },
                    },
                    {
                        key: "isActive",
                        title: "All statuses",
                        selectedValue: params.isActive,
                        options: [
                            { label: "All statuses", value: "" },
                            { label: "Active", value: "true" },
                            { label: "Inactive", value: "false" },
                        ],
                        onChange: (value) => {
                            setParams({ isActive: value || "", page: 1 });
                        },
                    },
                ]}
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
                data={products}
                columns={columns}
                loading={loading}
                sortingMode="client"
                emptyMessage="No products found."
            />

            <PaginationFooter
                pagination={paginationInfo}
                onPageChange={(newPage) => setParams({ page: newPage })}
                onPageSizeChange={(newLimit) => setParams({ limit: newLimit, page: 1 })}
                entityName="products"
            />
        </ListLayout>
    );
}
