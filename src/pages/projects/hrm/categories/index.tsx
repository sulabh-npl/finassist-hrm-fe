import { useParams } from "@/pages/projects/hrm/router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { categoriesApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Search } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

interface Category {
    id: string;
    name: string;
    description?: string;
    createdAt: string;
}

export default function CategoriesPage() {
    const { orgId } = useParams<{ orgId: string }>();
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [formData, setFormData] = useState({ name: "", description: "" });
    const [submitting, setSubmitting] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        loadCategories();
    }, [page, search]);

    const loadCategories = async () => {
        try {
            setLoading(true);
            const response = await categoriesApi.list(orgId!, page, 10, { search });
            setCategories(response.data.data);
            setTotal(response.data.pagination.total);
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to load categories",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!formData.name.trim()) {
            toast({
                title: "Error",
                description: "Category name is required",
                variant: "destructive",
            });
            return;
        }

        try {
            setSubmitting(true);
            if (editingId) {
                await categoriesApi.update(orgId!, editingId, formData);
                toast({
                    title: "Success",
                    description: "Category updated successfully",
                });
            } else {
                await categoriesApi.create(orgId!, formData);
                toast({
                    title: "Success",
                    description: "Category created successfully",
                });
            }
            setIsOpen(false);
            setFormData({ name: "", description: "" });
            setEditingId(null);
            loadCategories();
        } catch (error) {
            toast({
                title: "Error",
                description: "Operation failed",
                variant: "destructive",
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this category?")) return;
        try {
            await categoriesApi.delete(orgId!, id);
            toast({ title: "Success", description: "Category deleted successfully" });
            loadCategories();
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to delete category",
                variant: "destructive",
            });
        }
    };

    const handleEdit = (category: Category) => {
        setEditingId(category.id);
        setFormData({
            name: category.name,
            description: category.description || "",
        });
        setIsOpen(true);
    };

    const closeDialog = () => {
        setIsOpen(false);
        setEditingId(null);
        setFormData({ name: "", description: "" });
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Categories</h1>
                <Dialog open={isOpen} onOpenChange={setIsOpen}>
                    <DialogTrigger asChild>
                        <Button
                            onClick={() => {
                                setEditingId(null);
                                setFormData({ name: "", description: "" });
                            }}
                        >
                            <Plus className="mr-2 h-4 w-4" /> Add Category
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>
                                {editingId ? "Edit Category" : "Create Category"}
                            </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">
                                    Name <span className="text-red-500">*</span>
                                </label>
                                <Input
                                    value={formData.name}
                                    onChange={(e) =>
                                        setFormData({ ...formData, name: e.target.value })
                                    }
                                    placeholder="Category name"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">
                                    Description
                                </label>
                                <Input
                                    value={formData.description}
                                    onChange={(e) =>
                                        setFormData({ ...formData, description: e.target.value })
                                    }
                                    placeholder="Category description"
                                />
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    onClick={handleSubmit}
                                    disabled={submitting}
                                    className="flex-1"
                                >
                                    {submitting && (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    )}
                                    {editingId ? "Update" : "Create"}
                                </Button>
                                <Button onClick={closeDialog} variant="outline" className="flex-1">
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg border">
                <div className="relative max-w-xs">
                    <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <Input
                        placeholder="Search categories..."
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        className="pl-10"
                    />
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 animate-spin" />
                </div>
            ) : categories.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No categories found</div>
            ) : (
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="px-6 py-3 text-left font-semibold">Name</th>
                                <th className="px-6 py-3 text-left font-semibold">Description</th>
                                <th className="px-6 py-3 text-left font-semibold">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.map((category) => (
                                <tr key={category.id} className="border-b hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium">{category.name}</td>
                                    <td className="px-6 py-4 text-gray-600">
                                        {category.description || "-"}
                                    </td>
                                    <td className="px-6 py-4 space-x-2">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleEdit(category)}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            className="hidden"
                                            onClick={() => handleDelete(category.id)}
                                        >
                                            Delete
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {total > 10 && (
                <div className="flex justify-center items-center gap-2 mt-4">
                    <Button
                        onClick={() => setPage(Math.max(1, page - 1))}
                        disabled={page === 1}
                        variant="outline"
                        size="sm"
                    >
                        Previous
                    </Button>
                    <span className="px-4 py-2">{page}</span>
                    <Button
                        onClick={() => setPage(page + 1)}
                        disabled={page * 10 >= total}
                        variant="outline"
                        size="sm"
                    >
                        Next
                    </Button>
                </div>
            )}
        </div>
    );
}
