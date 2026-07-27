import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { FileAttachments } from "@/components/modules/file-attachments";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    createContact,
    updateContact,
    type CreateContactInput,
    type UpdateContactInput,
} from "./api";
import type { Contact } from "@/types/contact";
import { useProject } from "@/providers/project-provider";

type ContactDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: "customer" | "supplier" | "stakeholder" | "all";
    contact?: Contact;
    onSuccess?: (contact: Contact) => void;
};

type FormState = {
    name: string;
    email: string;
    phone: string;
    address: string;
    pan: string;
    bio: string;
    attachments: string[];
    isCustomer: boolean;
    isSupplier: boolean;
    isStakeholder: boolean;
    isActive: boolean;
    isBusiness: boolean;
    creditDays: number;
};

export function ContactDialog({
    open,
    onOpenChange,
    contact,
    onSuccess,
    type,
}: ContactDialogProps) {
    const { projectId } = useProject();

    const [form, setForm] = useState<FormState>({
        name: "",
        email: "",
        phone: "",
        address: "",
        pan: "",
        bio: "",
        attachments: [],
        isCustomer: type === "customer" || type === "all",
        isSupplier: type === "supplier" || type === "all",
        isStakeholder: type === "stakeholder",
        isActive: true,
        isBusiness: false,
        creditDays: 7,
    });

    const [errors, setErrors] = useState<Partial<Record<keyof FormState | "api" | "role", string>>>(
        {},
    );
    const [isSaving, setIsSaving] = useState(false);

    const editing = Boolean(contact?.id);

    useEffect(() => {
        if (!open) return;

        if (contact) {
            setForm({
                name: contact.name || "",
                email: contact.email || "",
                phone: contact.phone || "",
                pan: contact.pan || "",
                address: contact.address || "",
                bio: contact.bio || "",
                attachments: contact.attachments || [],
                isCustomer: Boolean(contact.isCustomer),
                isSupplier: Boolean(contact.isSupplier),
                isStakeholder: Boolean(contact.isStakeholder),
                isActive: Boolean(contact.isActive),
                isBusiness: Boolean(contact.isBusiness),
                creditDays: contact.creditDays ?? 7,
            });
        } else {
            setForm({
                name: "",
                email: "",
                phone: "",
                pan: "",
                address: "",
                bio: "",
                attachments: [],
                isCustomer: type === "customer" || type === "all",
                isSupplier: type === "supplier" || type === "all",
                isStakeholder: type === "stakeholder",
                isActive: true,
                isBusiness: false,
                creditDays: 7,
            });
        }
        setErrors({});
    }, [open, contact, type]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
        if (errors[key] || errors.role) {
            setErrors((prev) => ({ ...prev, [key]: undefined, role: undefined }));
        }
    };

    const validateForm = (): boolean => {
        const newErrors: Partial<Record<keyof FormState | "role", string>> = {};
        let isValid = true;

        if (!form.name.trim()) {
            newErrors.name = "Name is required";
            isValid = false;
        }

        if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
            newErrors.email = "Invalid email address format";
            isValid = false;
        }

        if (
            form.creditDays === undefined ||
            isNaN(form.creditDays) ||
            form.creditDays < 0 ||
            !Number.isInteger(form.creditDays)
        ) {
            newErrors.creditDays = "Credit Days must be a non-negative integer";
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!projectId) {
            setErrors({ api: "Missing project context. Please refresh the page." });
            return;
        }

        if (!validateForm()) return;

        try {
            setIsSaving(true);
            setErrors({});

            const normalizedData = {
                name: form.name.trim(),
                bio: form.bio.trim() || null,
                email: form.email.trim() || null,
                phone: form.phone.trim() || null,
                pan: form.pan.trim() || null,
                address: form.address.trim() || null,
                attachments: form.attachments,
                isCustomer: form.isCustomer,
                isSupplier: form.isSupplier,
                isStakeholder: form.isStakeholder,
                isActive: form.isActive,
                isBusiness: form.isBusiness,
                creditDays: form.creditDays,
            };

            let saved: Contact;
            if (editing && contact) {
                saved = await updateContact(projectId, contact.id, normalizedData as UpdateContactInput);
            } else {
                saved = await createContact(projectId, normalizedData as CreateContactInput);
            }

            onSuccess?.(saved);
            onOpenChange(false);
        } catch (err: any) {
            setErrors({
                api: err?.response?.data?.message || "An unexpected error occurred while saving.",
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Helper classes
    const labelClasses = "block text-[11px] font-medium leading-[14px] text-[#414844] mb-1";
    const inputClasses = "w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#012d1d] focus-visible:border-[#012d1d] transition-colors h-10 shadow-none";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl w-full flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden border border-[#c1c8c2] bg-slate-50 rounded-xl shadow-lg [&>button]:hidden">

                {/* Header Section (Padding significantly reduced) */}
                <DialogHeader className="flex flex-row items-start justify-between px-4 py-4 border-b border-[#c1c8c2] bg-white m-0 space-y-0">
                    <div>
                        <DialogTitle className="text-[24px]  leading-[32px] tracking-tight font-semibold text-[#0d1c2f]">
                            {editing ? "Edit Contact" : "Create Contact"}
                        </DialogTitle>
                        <DialogDescription className="text-sm text-[#414844]">
                            {editing
                                ? "Update contact details for this project."
                                : "Add a new contact to this project. Fill out their basic information below."}
                        </DialogDescription>
                    </div>

                </DialogHeader>

                {/* Form & Scrollable Body */}
                <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-6 space-y-10">
                        {errors.api && (
                            <div className="rounded border border-[#ba1a1a] bg-[#ffdad6] p-3 text-sm text-[#93000a] mb-4">
                                {errors.api}
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                            {/* Full Name */}
                            <div className="col-span-1 md:col-span-2">
                                <label htmlFor="name" className={labelClasses}>
                                    Full Name <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <Input
                                    id="name"
                                    placeholder="Sarah Jenkins"
                                    value={form.name}
                                    onChange={(e) => setField("name", e.target.value)}
                                    className={`${inputClasses} ${errors.name ? "border-[#ba1a1a] focus-visible:ring-[#ba1a1a]" : ""}`}
                                />
                                {errors.name && <p className="text-[11px] text-[#ba1a1a] mt-1">{errors.name}</p>}
                            </div>

                            {/* Email Address */}
                            <div>
                                <label htmlFor="email" className={labelClasses}>
                                    Email Address
                                </label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="sarah.j@example.com"
                                    value={form.email}
                                    onChange={(e) => setField("email", e.target.value)}
                                    className={`${inputClasses} ${errors.email ? "border-[#ba1a1a] focus-visible:ring-[#ba1a1a]" : ""}`}
                                />
                                {errors.email && <p className="text-[11px] text-[#ba1a1a] mt-1">{errors.email}</p>}
                            </div>

                            {/* Phone Number */}
                            <div>
                                <label htmlFor="phone" className={labelClasses}>
                                    Phone Number
                                </label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    placeholder="+1 (555) 123-4567"
                                    value={form.phone}
                                    onChange={(e) => setField("phone", e.target.value)}
                                    className={inputClasses}
                                />
                            </div>

                            {/* PAN Number */}
                            <div>
                                <label htmlFor="pan" className={labelClasses}>
                                    PAN Number
                                </label>
                                <Input
                                    id="pan"
                                    placeholder="ABCDE1234F"
                                    value={form.pan}
                                    onChange={(e) => setField("pan", e.target.value)}
                                    className={`${inputClasses} uppercase`}
                                />
                            </div>

                            {/* Credit Days */}
                            <div>
                                <label htmlFor="creditDays" className={labelClasses}>
                                    Credit Days
                                </label>
                                <Input
                                    id="creditDays"
                                    type="number"
                                    placeholder="30"
                                    value={form.creditDays}
                                    onChange={(e) =>
                                        setField("creditDays", parseInt(e.target.value) >= 0 ? parseInt(e.target.value) : 0)
                                    }
                                    className={`${inputClasses} ${errors.creditDays ? "border-[#ba1a1a] focus-visible:ring-[#ba1a1a]" : ""}`}
                                />
                                {errors.creditDays && <p className="text-[11px] text-[#ba1a1a] mt-1">{errors.creditDays}</p>}
                            </div>

                            {/* Address */}
                            <div className="col-span-1 md:col-span-2">
                                <label htmlFor="address" className={labelClasses}>
                                    Address
                                </label>
                                <Input
                                    id="address"
                                    type="text"
                                    placeholder="123 Corporate Blvd, Suite 400..."
                                    value={form.address}
                                    onChange={(e) => setField("address", e.target.value)}
                                    className={inputClasses}
                                />
                            </div>

                            {/* Notes / Bio */}
                            <div className="col-span-1 md:col-span-2">
                                <label htmlFor="bio" className={labelClasses}>
                                    Notes / Bio
                                </label>
                                <textarea
                                    id="bio"
                                    rows={3}
                                    className="w-full bg-white border border-[#c1c8c2] rounded px-2 py-2 text-sm text-[#0d1c2f] focus:outline-none focus:border-[#012d1d] focus:ring-1 focus:ring-[#012d1d] transition-colors resize-none"
                                    placeholder="Any additional notes about this contact..."
                                    value={form.bio}
                                    onChange={(e) => setField("bio", e.target.value)}
                                />
                            </div>
                        </div>

                        <hr className="border-[#c1c8c2]" />

                        <FileAttachments
                            value={form.attachments}
                            onChange={(attachments) => setField("attachments", attachments)}
                            label="Contact Attachments"
                            description="Upload agreements, receipts, identity scans, or other supporting files."
                        />
                    </div>

                    {/* Footer / Actions */}
                    <DialogFooter className="p-4 border-t border-[#c1c8c2] bg-white flex flex-col md:flex-row md:flex-wrap md:items-center gap-4 m-0">

                        {/* Left Side Controls */}
                        <div className="flex flex-col md:flex-row items-center gap-6 w-full md:w-auto">

                            {/* Selection Group */}
                            <div className="flex rounded border border-[#c1c8c2] overflow-hidden bg-white w-full md:w-auto">
                                <label
                                    className={`cursor-pointer flex-1 md:flex-none px-4 py-2 text-[12px] font-semibold border-r border-[#c1c8c2] transition-colors flex items-center justify-center ${form.isCustomer ? "bg-[#3b78eb] text-white" : "text-[#414844] hover:bg-[#eff4ff]"
                                        }`}
                                >
                                    <Checkbox
                                        checked={form.isCustomer}
                                        onCheckedChange={(checked) => setField("isCustomer", Boolean(checked))}
                                        className="sr-only hidden"
                                    />
                                    Customer
                                </label>
                                <label
                                    className={`cursor-pointer flex-1 md:flex-none px-4 py-2 text-[12px] font-semibold border-r border-[#c1c8c2] transition-colors flex items-center justify-center ${form.isSupplier ? "bg-[#3b78eb] text-white" : "text-[#414844] hover:bg-[#eff4ff]"
                                        }`}
                                >
                                    <Checkbox
                                        checked={form.isSupplier}
                                        onCheckedChange={(checked) => setField("isSupplier", Boolean(checked))}
                                        className="sr-only hidden"
                                    />
                                    Supplier
                                </label>
                                <label
                                    className={`cursor-pointer flex-1 md:flex-none px-4 py-2 text-[12px] font-semibold transition-colors flex items-center justify-center ${form.isStakeholder ? "bg-[#3b78eb] text-white" : "text-[#414844] hover:bg-[#eff4ff]"
                                        }`}
                                >
                                    <Checkbox
                                        checked={form.isStakeholder}
                                        onCheckedChange={(checked) => setField("isStakeholder", Boolean(checked))}
                                        className="sr-only hidden"
                                    />
                                    Shareholder
                                </label>
                            </div>

                            {/* Shadcn Switch for Active Account */}
                            <div className="flex items-center gap-2">
                                <Switch
                                    id="active-account"
                                    checked={form.isActive}
                                    onCheckedChange={(checked) => setField("isActive", checked)}
                                />
                                <label
                                    htmlFor="active-account"
                                    className="text-[12px] font-semibold tracking-wide text-[#0d1c2f] cursor-pointer whitespace-nowrap"
                                >
                                    Active
                                </label>

                                <div className="w-px h-4 bg-[#c1c8c2] mx-2" />

                                <Switch
                                    id="business-account"
                                    checked={form.isBusiness}
                                    onCheckedChange={(checked) => setField("isBusiness", checked)}
                                />
                                <label
                                    htmlFor="business-account"
                                    className="text-[12px] font-semibold tracking-wide text-[#0d1c2f] cursor-pointer whitespace-nowrap"
                                >
                                    Business
                                </label>
                                {errors.role && <p className="text-[11px] text-[#ba1a1a] ml-2">{errors.role}</p>}
                            </div>
                        </div>

                        {/* Right Side Actions */}
                        <div className="flex items-center gap-3 w-full md:w-auto justify-end md:ml-auto mt-4 md:mt-0">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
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
                                    <span>{editing ? "Save Changes" : "Create Contact"}</span>
                                )}
                            </Button>
                        </div>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}