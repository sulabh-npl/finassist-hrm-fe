import { useEffect, useState } from "react";
import { Plus, AlertCircle, Loader2, Edit, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from "@/components/ui/dialog";
import { useProject } from "@/providers/project-provider";
import type { ContactIndividual } from "@/types/contact";
import {
    listContactIndividuals,
    createContactIndividual,
    updateContactIndividual,
    deleteContactIndividual,
    type CreateContactIndividualInput,
    type UpdateContactIndividualInput
} from "./api";
import type { ColumnDef } from "@tanstack/react-table";
import { SimpleTable } from "@/components/modules/simple-table";

interface ContactIndividualsProps {
    contactId: string;
}

export function ContactIndividuals({ contactId }: ContactIndividualsProps) {
    const { projectId } = useProject();
    const [individuals, setIndividuals] = useState<ContactIndividual[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        bio: "",
        address: "",
    });
    const [formError, setFormError] = useState<string | null>(null);

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [individualToDelete, setIndividualToDelete] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const fetchIndividuals = async () => {
        if (!projectId || !contactId) return;
        try {
            setLoading(true);
            const data = await listContactIndividuals(projectId, contactId);
            setIndividuals(data);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Failed to fetch individuals");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void fetchIndividuals();
    }, [projectId, contactId]);

    const handleOpenDialog = (ind?: ContactIndividual) => {
        if (ind) {
            setEditingId(ind.id);
            setForm({
                name: ind.name,
                email: ind.email || "",
                phone: ind.phone || "",
                bio: ind.bio || "",
                address: ind.address || "",
            });
        } else {
            setEditingId(null);
            setForm({
                name: "",
                email: "",
                phone: "",
                bio: "",
                address: "",
            });
        }
        setFormError(null);
        setDialogOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!projectId) return;

        if (!form.name.trim()) {
            setFormError("Name is required");
            return;
        }

        try {
            setIsSaving(true);
            setFormError(null);

            const payload = {
                name: form.name.trim(),
                email: form.email.trim() || null,
                phone: form.phone.trim() || null,
                bio: form.bio.trim() || null,
                address: form.address.trim() || null,
            };

            if (editingId) {
                await updateContactIndividual(projectId, contactId, editingId, payload as UpdateContactIndividualInput);
            } else {
                await createContactIndividual(projectId, contactId, payload as CreateContactIndividualInput);
            }

            setDialogOpen(false);
            void fetchIndividuals();
        } catch (err: any) {
            setFormError(err?.response?.data?.message || "Failed to save");
        } finally {
            setIsSaving(false);
        }
    };

    const confirmDelete = (id: string) => {
        setIndividualToDelete(id);
        setDeleteDialogOpen(true);
    };

    const handleDelete = async () => {
        if (!projectId || !individualToDelete) return;

        try {
            setIsDeleting(true);
            await deleteContactIndividual(projectId, contactId, individualToDelete);
            setDeleteDialogOpen(false);
            setIndividualToDelete(null);
            void fetchIndividuals();
        } catch (err: any) {
            setFormError(err?.response?.data?.message || "Failed to delete");
        } finally {
            setIsDeleting(false);
        }
    };

    const columns: ColumnDef<ContactIndividual>[] = [
        {
            accessorKey: "name",
            header: "Name",
        },
        {
            accessorKey: "email",
            header: "Email",
        },
        {
            accessorKey: "phone",
            header: "Phone",
        },
        {
            accessorKey: "address",
            header: "Address",
        },
        {
            accessorKey: "bio",
            header: "Bio",
        },
        {
            accessorKey: "actions",
            header: "Actions",
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleOpenDialog(row.original)}>
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => confirmDelete(row.original.id)}>
                        <Trash className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    const labelClasses = "block text-[11px] font-medium leading-[14px] text-[#414844] mb-1";
    const inputClasses = "w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 shadow-none";

    return (
        <div className="rounded-sm border border-gray-200 bg-white shadow-sm flex flex-col mt-6">
            <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-semibold text-gray-900">
                        Contact Individuals
                    </h2>
                    <Button onClick={() => handleOpenDialog()} className="bg-[#004D40] text-white hover:bg-[#00382E] h-9 px-6 rounded-sm shadow-sm">
                        <Plus className="mr-2 h-4 w-4" /> Add Individual
                    </Button>
                </div>


                {
                    error && (
                        <div className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                            <p>{error}</p>
                        </div>
                    )
                }
                <SimpleTable
                    columns={columns}
                    data={individuals}
                    loading={loading}
                />
            </div>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-xl w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-slate-50 rounded-xl shadow-lg [&>button]:hidden">
                    <DialogHeader className="flex flex-row items-start justify-between px-4 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                        <div>
                            <DialogTitle className="text-[24px] leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                                {editingId ? "Edit Individual" : "Add Individual"}
                            </DialogTitle>
                            <DialogDescription className="text-sm text-[#414844]">
                                {editingId
                                    ? "Update details for this individual."
                                    : "Add a new individual to this contact."}
                            </DialogDescription>
                        </div>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {formError && (
                                <div className="rounded border border-[#ba1a1a] bg-[#ffdad6] p-3 text-sm text-[#93000a]">
                                    {formError}
                                </div>
                            )}

                            <div>
                                <label className={labelClasses}>
                                    Full Name <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <Input
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    className={`${inputClasses} ${formError === "Name is required" ? "border-[#ba1a1a] focus-visible:ring-[#ba1a1a]" : ""}`}
                                    placeholder="Sarah Jenkins"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                <div>
                                    <label className={labelClasses}>Email Address</label>
                                    <Input
                                        type="email"
                                        value={form.email}
                                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                                        className={inputClasses}
                                        placeholder="sarah.j@example.com"
                                    />
                                </div>
                                <div>
                                    <label className={labelClasses}>Phone Number</label>
                                    <Input
                                        value={form.phone}
                                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                        className={inputClasses}
                                        placeholder="+1 (555) 123-4567"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelClasses}>Address</label>
                                <Input
                                    value={form.address}
                                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                                    className={inputClasses}
                                    placeholder="123 Corporate Blvd, Suite 400..."
                                />
                            </div>

                            <div>
                                <label className={labelClasses}>Bio / Notes</label>
                                <textarea
                                    value={form.bio}
                                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                                    className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus:outline-none focus:border-[#012d1d] focus:ring-1 focus:ring-[#012d1d] transition-colors resize-none"
                                    rows={3}
                                    placeholder="Any additional notes about this individual..."
                                />
                            </div>
                        </div>
                        <DialogFooter className="p-4 border-t border-[#c1c8c2] bg-white flex flex-col md:flex-row items-center justify-end gap-4 m-0 sm:justify-end">
                            <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setDialogOpen(false)}
                                    disabled={isSaving}
                                    className="px-4 py-2 text-[12px] font-semibold text-[#414844] bg-transparent border border-[#c1c8c2] rounded hover:bg-[#eff4ff] transition-colors w-full md:w-auto h-10 shadow-none"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={isSaving}
                                    className="px-4 py-2 text-[12px] font-semibold text-white bg-[#1b4332] rounded hover:bg-[#1b4332]/90 transition-opacity flex items-center justify-center gap-2 w-full md:w-auto h-10 border-none shadow-sm"
                                >
                                    {isSaving ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <span>{editingId ? "Save Changes" : "Add Individual"}</span>
                                    )}
                                </Button>
                            </div>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Custom Delete Dialog */}
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent className="sm:max-w-md bg-slate-50 border border-[#c1c8c2] rounded-xl shadow-lg p-0 overflow-hidden [&>button]:hidden">
                    <DialogHeader className="px-4 py-4 border-b border-[#c1c8c2] bg-white">
                        <DialogTitle className="text-xl font-semibold text-[#0d1c2f]">
                            Confirm Deletion
                        </DialogTitle>
                        <DialogDescription className="text-sm text-[#414844]">
                            Are you sure you want to delete this individual? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="p-4 border-t border-[#c1c8c2] bg-white flex flex-col md:flex-row items-center justify-end gap-4 m-0 sm:justify-end">
                        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setDeleteDialogOpen(false);
                                    setIndividualToDelete(null);
                                }}
                                disabled={isDeleting}
                                className="px-4 py-2 text-[12px] font-semibold text-[#414844] bg-transparent border border-[#c1c8c2] rounded hover:bg-[#eff4ff] transition-colors w-full md:w-auto h-10 shadow-none"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={handleDelete}
                                disabled={isDeleting}
                                className="px-4 py-2 text-[12px] font-semibold text-white bg-red-600 rounded hover:bg-red-700 transition-opacity flex items-center justify-center gap-2 w-full md:w-auto h-10 border-none shadow-sm"
                            >
                                {isDeleting ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <span>Delete</span>
                                )}
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
