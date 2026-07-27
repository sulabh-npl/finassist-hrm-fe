import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { useQuerySync } from "@/hooks/use-query-sync";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SimpleTable } from "@/components/modules/simple-table";
import type { Contact } from "@/types/contact";
import { getContacts, type ListContactsInput } from "./api";
import { exportTable, fetchAllPages } from "@/utils/export";
import { ContactDialog } from "./contact-dialog";
import { useProject } from "@/providers/project-provider";
import PaginationFooter from "@/components/modules/pagination-footer";
import type { PaginationInfo } from "@/types/utils";
import { usePermissions } from "@/hooks/use-permissions";
import { ProjectLink } from "@/components/base/ProjectLink";
import ListLayout from "@/layouts/ListLayout";
import Filter from "@/components/forms/filter";

const contactQuerySchema = z.object({
    page: z.coerce.number().default(1),
    limit: z.coerce.number().default(10),
    search: z.string().default(""),
    add: z
        .string()
        .optional()
        .transform((v) => v === "true"),
    isActive: z
        .string()
        .optional()
        .transform((v) => (v === "true" ? true : v === "false" ? false : undefined)),
});

type ContactQuery = z.infer<typeof contactQuerySchema>;

interface ContactListPageProps {
    type?: "customer" | "supplier" | "stakeholder" | "all";
}

export default function ContactsListPage({ type = "all" }: ContactListPageProps) {
    const { projectId } = useProject();
    const { params, stableParams, setParams, clearParams } = useQuerySync<ContactQuery>({
        schema: contactQuerySchema,
        defaults: {
            page: 1,
            limit: 10,
            search: "",
            add: false,
            isActive: undefined,
        },
    });
    const { hasPermission } = usePermissions();
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [paginationInfo, setPaginationInfo] = useState<PaginationInfo>({
        page: stableParams.page,
        limit: stableParams.limit,
        total: 0,
        totalPages: 1,
        hasPrev: false,
        hasNext: false,
    });

    const [selectedContact, setSelectedContact] = useState<Contact | undefined>(undefined);
    const dialogOpen = params.add;

    const basePath =
        type === "customer"
            ? `/dash/projects/${projectId}/sales/customers`
            : type === "supplier"
                ? `/dash/projects/${projectId}/purchases/suppliers`
                : `/dash/projects/${projectId}/sales/customers`;

    const fetchContacts = async () => {
        if (!projectId) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const query: ListContactsInput = {
                page: stableParams.page,
                limit: stableParams.limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
                ...(stableParams.isActive !== undefined ? { isActive: stableParams.isActive } : {}),
                ...(type === "customer" ? { isCustomer: true } : {}),
                ...(type === "supplier" ? { isSupplier: true } : {}),
                ...(type === "stakeholder" ? { isStakeholder: true } : {}),
            };

            const response = await getContacts(projectId, query);
            setContacts(response.data);
            setPaginationInfo(response.pagination);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to fetch contacts");
            setContacts([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchContacts();
        }, 250);

        return () => clearTimeout(timer);
    }, [
        projectId,
        stableParams.page,
        stableParams.limit,
        stableParams.search,
        stableParams.isActive,
        type,
    ]);

    const handleCreate = () => {
        setSelectedContact(undefined);
        setParams({ add: true });
    };

    const handleDialogOpenChange = (open: boolean) => {
        setParams({ add: open });

        if (!open) {
            setSelectedContact(undefined);
        }
    };

    const handleDialogSuccess = async () => {
        await fetchContacts();
    };

    // const toggleTriState = (value: boolean | undefined) => {
    //     if (value === undefined) {
    //         setParams({ isActive: true, page: 1 });
    //         return;
    //     }
    //     if (value === true) {
    //         setParams({ isActive: false, page: 1 });
    //         return;
    //     }
    //     setParams({ isActive: undefined, page: 1 });
    // };

    const handleExport = async () => {
        if (!projectId || exporting) {
            return;
        }

        try {
            setExporting(true);
            const baseQuery: ListContactsInput = {
                page: 1,
                limit: stableParams.limit,
                ...(stableParams.search.trim() ? { search: stableParams.search.trim() } : {}),
                ...(stableParams.isActive !== undefined ? { isActive: stableParams.isActive } : {}),
                ...(type === "customer" ? { isCustomer: true } : {}),
                ...(type === "supplier" ? { isSupplier: true } : {}),
                ...(type === "stakeholder" ? { isStakeholder: true } : {}),
            };

            const exportContacts = await fetchAllPages(
                (query) => getContacts(projectId, query),
                baseQuery,
            );

            exportTable({
                dataType: "contacts",
                columns: [
                    { header: "Name", value: (contact) => contact.name },
                    { header: "Code", value: (contact) => contact.code || "-" },
                    { header: "Email", value: (contact) => contact.email || "-" },
                    { header: "Phone", value: (contact) => contact.phone || "-" },
                    {
                        header: "Status",
                        value: (contact) => (contact.isActive ? "Active" : "Inactive"),
                    },
                ],
                rows: exportContacts,
            });
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to export contacts.");
        } finally {
            setExporting(false);
        }
    };

    const columns = useMemo<ColumnDef<Contact>[]>(
        () => [
            {
                accessorKey: "name",
                header: "Name",
                cell: ({ row }) => (
                    <ProjectLink
                        entityId={row.original.id}
                        type={
                            type === "supplier"
                                ? "SUPPLIER"
                                : type === "all" || type === "stakeholder"
                                    ? "STAKEHOLDER"
                                    : "CUSTOMER"
                        }
                    >
                        {row.original.name}
                    </ProjectLink>
                ),
            },
            {
                accessorKey: "code",
                header: "Code",
                cell: ({ row }) => row.original.code || "-",
            },
            {
                accessorKey: "email",
                header: "Email",
                cell: ({ row }) => row.original.email || "-",
            },
            {
                accessorKey: "phone",
                header: "Phone",
                cell: ({ row }) => row.original.phone || "-",
            },
            {
                accessorKey: "isActive",
                header: "Status",
                cell: ({ row }) => (
                    <Badge variant={row.original.isActive ? "default" : "secondary"}>
                        {row.original.isActive ? "Active" : "Inactive"}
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
                    <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                            <ProjectLink
                                entityId={row.original.id}
                                type={type === "supplier" ? "SUPPLIER" : "CUSTOMER"}
                            >
                                View
                            </ProjectLink>
                        </Button>
                    </div>
                ),
            },
        ],
        [basePath],
    );

    return (
        <ListLayout
            title="Contacts"
            subtitle="Directory and relationship records for this project."
            onCreate={hasPermission("MANAGE_CONTACT") ? handleCreate : undefined}
            onExport={hasPermission("MANAGE_CONTACT") ? handleExport : undefined}
        >
            <ContactDialog
                open={dialogOpen}
                onOpenChange={handleDialogOpenChange}
                contact={selectedContact}
                onSuccess={() => {
                    void handleDialogSuccess();
                }}
                type={type}
            />
            <Filter
                searchQuery={params.search}
                onSearchQueryChange={(value) => {
                    setParams({ search: value || "", page: 1 });
                }}
                clearFilters={() => {
                    clearParams();
                }}
            />

            {error ? (
                <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            <SimpleTable
                data={contacts}
                columns={columns}
                loading={loading}
                sortingMode="client"
                emptyMessage="No contacts found."
            />

            <PaginationFooter
                pagination={paginationInfo}
                onPageChange={(newPage) => setParams({ page: newPage })}
                onPageSizeChange={(newLimit) => {
                    setParams({ limit: newLimit, page: 1 });
                }}
                pageSizeOptions={[10, 20, 50, 100]}
                entityName="Contacts"
            />
        </ListLayout>
    );
}
