import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
    Loader2,
    UploadCloud,
    Check,
    ChevronRight,
    ChevronLeft,
    Building2,
    Package,
    Users,
    ShoppingCart,
    Truck,
    BookOpen,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { CreateProjectAPI } from "./api";
import { uploadFile } from "@/utils/file";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------
const schema = z.object({
    name: z.string().min(1, "Project name is required"),
    description: z.string().optional().nullable(),
    contact: z.string().optional().nullable(),
    pan: z.string().optional().nullable(),
    domain: z.string().optional().nullable(),

    logo: z.string().optional().nullable(),

    // Allow Editing and Modules - Only if Non IRD verified version
    allowEditing: z.boolean().optional().default(false),

    // Enable/Disable Modules
    isHRMEnabled: z.boolean().optional().default(false),
    isInventoryEnabled: z.boolean().optional().default(false),
    isSalesEnabled: z.boolean().optional().default(false),
    isPurchaseEnabled: z.boolean().optional().default(false),
    isAccountingEnabled: z.boolean().optional().default(false),
    isHotelEnabled: z.boolean().optional().default(false),
    isKitchenEnabled: z.boolean().optional().default(false),

    inventoryDepreciationRate: z.coerce.number().min(0).optional(),
});

type FormValues = z.infer<typeof schema>;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const STEP_LABELS = ["Project Details", "Modules", "Review & Create"] as const;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function CreateProjectPage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [step, setStep] = useState(0); // 0-indexed
    const [uploading, setUploading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const form = useForm<FormValues>({
        resolver: zodResolver(schema) as any,
        defaultValues: {
            name: "",
            description: "",
            contact: "",
            pan: "",
            domain: "",
            logo: "",
            allowEditing: false,
            isHRMEnabled: false,
            isInventoryEnabled: false,
            isSalesEnabled: false,
            isPurchaseEnabled: false,
            isAccountingEnabled: true,
            inventoryDepreciationRate: 0,
        },
    });

    const {
        watch,
        setValue,
        trigger,
        handleSubmit,
        formState: { errors },
    } = form;

    const values = watch();
    const isInventoryEnabled = values.isInventoryEnabled;

    // RBAC Check
    if (user && user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
        return (
            <div className="flex h-[60vh] flex-col items-center justify-center space-y-4">
                <div className="rounded-full bg-red-50 p-4">
                    <Building2 className="h-12 w-12 text-red-500" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
                <p className="text-slate-500 text-center max-w-md">
                    Only administrators are allowed to create new projects. Please contact your
                    system administrator if you believe this is an error.
                </p>
                <Button onClick={() => navigate("/dash/projects")}>Back to Projects</Button>
            </div>
        );
    }

    // --- handlers ---

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            setUploading(true);
            const res = await uploadFile(file);
            setValue("logo", res.url);
            toast.success("Logo uploaded");
        } catch {
            toast.error("Failed to upload logo");
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const goNext = async () => {
        if (step === 0) {
            const ok = await trigger(["name"]);
            if (!ok) return;
        }
        setStep((s) => Math.min(s + 1, 2));
    };

    const goBack = () => setStep((s) => Math.max(s - 1, 0));

    const onSubmit = async (data: FormValues) => {
        try {
            setIsSubmitting(true);
            const project = await CreateProjectAPI(data);
            toast.success("Project created successfully");
            navigate(`/dash/projects/${project.id}/base/home`, { replace: true });
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to create project");
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- render helpers ---

    const renderStepIndicator = () => (
        <div className="flex items-center gap-2">
            {STEP_LABELS.map((label, i) => {
                const done = step > i;
                const active = step === i;
                return (
                    <div key={label} className="flex items-center gap-2">
                        {i > 0 && (
                            <div
                                className={cn(
                                    "hidden sm:block h-px w-8 transition-colors",
                                    done ? "bg-white/60" : "bg-white/20",
                                )}
                            />
                        )}
                        <button
                            type="button"
                            onClick={() => {
                                if (done) setStep(i);
                            }}
                            className={cn(
                                "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-all select-none",
                                active && "bg-white/20 text-white backdrop-blur-sm",
                                done && "text-white/80 hover:text-white cursor-pointer",
                                !active && !done && "text-white/40 cursor-default",
                            )}
                        >
                            <span
                                className={cn(
                                    "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold",
                                    active && "bg-white text-[#1f2a44]",
                                    done && "bg-white/30 text-white",
                                    !active && !done && "bg-white/10 text-white/40",
                                )}
                            >
                                {done ? <Check className="h-3 w-3" /> : i + 1}
                            </span>
                            <span className="hidden sm:inline">{label}</span>
                        </button>
                    </div>
                );
            })}
        </div>
    );

    // --- Step 1: project details ---

    const renderStep1 = () => (
        <div className="space-y-8">
            {/* Logo + Name row */}
            <div className="flex items-start gap-6">
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    {values.logo ? (
                        <>
                            <img
                                src={values.logo}
                                alt="Project logo"
                                className="h-full w-full object-cover"
                            />
                            <button
                                type="button"
                                onClick={() => setValue("logo", "")}
                                className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/60 text-white hover:bg-slate-900/80 transition-colors"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </>
                    ) : (
                        <span className="text-xs font-medium text-slate-400">No Logo</span>
                    )}
                    {uploading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm">
                            <Loader2 className="h-6 w-6 animate-spin text-slate-900" />
                        </div>
                    )}
                </div>

                <div className="flex flex-col justify-center gap-2 flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-slate-900">Project Logo</h3>
                    <p className="text-xs text-slate-500">
                        Displayed across modules and reports. Recommended 256×256px.
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                        >
                            <UploadCloud className="mr-2 h-4 w-4" />
                            {values.logo ? "Change" : "Upload"}
                        </Button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            accept="image/*"
                            className="hidden"
                            onChange={handleLogoUpload}
                        />
                    </div>
                </div>
            </div>

            {/* Form Fields */}
            <div className="grid gap-6">
                <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                        Project Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                        placeholder="e.g. Acme Traders"
                        {...form.register("name")}
                        className={cn(
                            "max-w-md",
                            errors.name && "border-red-300 focus-visible:ring-red-300",
                        )}
                    />
                    {errors.name && (
                        <p className="mt-1.5 text-xs text-red-600">{errors.name.message}</p>
                    )}
                </div>

                <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                        Description
                    </label>
                    <textarea
                        className="min-h-[100px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:border-transparent resize-y"
                        placeholder="Briefly describe the purpose of this project..."
                        {...form.register("description")}
                    />
                </div>

                <div className="grid gap-6 sm:grid-cols-2 max-w-2xl">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Primary Contact
                        </label>
                        <Input placeholder="e.g. +977 98..." {...form.register("contact")} />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            VAT / PAN Number
                        </label>
                        <Input placeholder="Enter PAN number" {...form.register("pan")} />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Domain / Industry
                        </label>
                        <Input
                            placeholder="trading, manufacturing, retail..."
                            {...form.register("domain")}
                        />
                    </div>
                </div>
            </div>

            {/* Allow Editing toggle */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 max-w-2xl">
                <div>
                    <p className="text-sm font-medium text-slate-900">Allow Editing</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Allow modification of historical records (Non-IRD verified version)
                    </p>
                </div>
                <Switch
                    checked={values.allowEditing}
                    onCheckedChange={(v) => setValue("allowEditing", v)}
                />
            </div>
        </div>
    );

    // --- Step 2: modules ---

    const modules = [
        {
            key: "isAccountingEnabled" as const,
            label: "Accounting",
            desc: "Core ledger, journal entries and financial reporting",
            icon: BookOpen,
            locked: true,
            color: "text-sky-600 bg-sky-50 border-sky-200",
        },
        {
            key: "isHRMEnabled" as const,
            label: "HRM",
            desc: "Payroll, attendance and employee management",
            icon: Users,
            locked: false,
            color: "text-violet-600 bg-violet-50 border-violet-200",
        },
        {
            key: "isInventoryEnabled" as const,
            label: "Inventory",
            desc: "Stock tracking, warehouse and product management",
            icon: Package,
            locked: false,
            color: "text-amber-600 bg-amber-50 border-amber-200",
        },
    ];

    const subModules = [
        {
            key: "isSalesEnabled" as const,
            label: "Sales",
            desc: "Invoicing and customer orders",
            icon: ShoppingCart,
        },
        {
            key: "isPurchaseEnabled" as const,
            label: "Purchase",
            desc: "Supplier orders and acquisitions",
            icon: Truck,
        },
    ];

    const renderStep2 = () => (
        <div className="space-y-6">
            <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Configure Modules
                </p>
                <p className="mt-1 text-sm text-slate-600">
                    Choose which modules to enable for this project. You can change these later in
                    settings.
                </p>
            </div>

            <div className="space-y-3">
                {modules.map((m) => {
                    const Icon = m.icon;
                    const enabled = values[m.key];
                    return (
                        <div
                            key={m.key}
                            className={cn(
                                "flex items-center justify-between rounded-xl border p-4 transition-colors",
                                enabled
                                    ? "border-slate-200 bg-white"
                                    : "border-slate-100 bg-slate-50/50",
                            )}
                        >
                            <div className="flex items-center gap-4">
                                <div
                                    className={cn(
                                        "flex h-10 w-10 items-center justify-center rounded-lg border",
                                        m.color,
                                    )}
                                >
                                    <Icon className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-slate-900">{m.label}</p>
                                    <p className="text-xs text-slate-500 mt-0.5">{m.desc}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                {m.locked && (
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 border border-slate-200 px-2 py-0.5 rounded">
                                        Required
                                    </span>
                                )}
                                <Switch
                                    checked={enabled}
                                    disabled={m.locked}
                                    onCheckedChange={(v) => {
                                        setValue(m.key, v);
                                        if (m.key === "isInventoryEnabled" && !v) {
                                            setValue("isSalesEnabled", false);
                                            setValue("isPurchaseEnabled", false);
                                        }
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}

                {/* Sub-modules that depend on inventory */}
                {isInventoryEnabled && (
                    <div className="ml-6 border-l-2 border-amber-200 pl-4 space-y-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">
                            Inventory Sub-modules
                        </p>
                        {subModules.map((m) => {
                            const Icon = m.icon;
                            const enabled = values[m.key];
                            return (
                                <div
                                    key={m.key}
                                    className={cn(
                                        "flex items-center justify-between rounded-lg border p-3 transition-colors",
                                        enabled
                                            ? "border-slate-200 bg-white"
                                            : "border-slate-100 bg-slate-50/50",
                                    )}
                                >
                                    <div className="flex items-center gap-3">
                                        <Icon className="h-4 w-4 text-slate-500" />
                                        <div>
                                            <p className="text-sm font-medium text-slate-900">
                                                {m.label}
                                            </p>
                                            <p className="text-xs text-slate-500">{m.desc}</p>
                                        </div>
                                    </div>
                                    <Switch
                                        checked={enabled}
                                        onCheckedChange={(v) => setValue(m.key, v)}
                                    />
                                </div>
                            );
                        })}

                        <div className="pt-2">
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Depreciation Rate
                            </label>
                            <div className="relative max-w-[200px]">
                                <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    {...form.register("inventoryDepreciationRate")}
                                    className="pr-12"
                                />
                                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                                    <span className="text-xs text-slate-400">% / yr</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    // --- Step 3: review ---

    const enabledModuleNames = [
        "Accounting",
        ...(values.isHRMEnabled ? ["HRM"] : []),
        ...(values.isInventoryEnabled ? ["Inventory"] : []),
        ...(values.isSalesEnabled ? ["Sales"] : []),
        ...(values.isPurchaseEnabled ? ["Purchase"] : []),
    ];

    const renderStep3 = () => (
        <div className="space-y-6">
            <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Review Configuration
                </p>
                <p className="mt-1 text-sm text-slate-600">
                    Verify everything looks correct before creating.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                {/* Project Info */}
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:col-span-2">
                    <div className="flex items-start gap-4">
                        {values.logo ? (
                            <img
                                src={values.logo}
                                alt=""
                                className="h-14 w-14 rounded-lg border border-slate-200 object-cover"
                            />
                        ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
                                <Building2 className="h-6 w-6 text-slate-400" />
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <p className="text-lg font-semibold text-slate-900 truncate">
                                {values.name || "Untitled Project"}
                            </p>
                            <p className="mt-1 text-sm text-slate-500 line-clamp-2">
                                {values.description || "No description provided"}
                            </p>
                        </div>
                    </div>
                </article>

                {/* Contact & Tax */}
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                        Business Details
                    </p>
                    <dl className="mt-3 space-y-2 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-slate-500">Contact</dt>
                            <dd className="font-medium text-slate-900">{values.contact || "—"}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-slate-500">PAN</dt>
                            <dd className="font-medium text-slate-900">{values.pan || "—"}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-slate-500">Domain</dt>
                            <dd className="font-medium text-slate-900">{values.domain || "—"}</dd>
                        </div>
                    </dl>
                </article>

                {/* Settings */}
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                        Settings
                    </p>
                    <dl className="mt-3 space-y-2 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-slate-500">Editing</dt>
                            <dd className="font-medium text-slate-900">
                                {values.allowEditing ? "Allowed" : "Restricted"}
                            </dd>
                        </div>
                        {values.isInventoryEnabled && (
                            <div className="flex justify-between">
                                <dt className="text-slate-500">Depreciation</dt>
                                <dd className="font-medium text-slate-900">
                                    {values.inventoryDepreciationRate}% / yr
                                </dd>
                            </div>
                        )}
                    </dl>
                </article>

                {/* Modules */}
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:col-span-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                        Enabled Modules
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {enabledModuleNames.map((name) => (
                            <span
                                key={name}
                                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                            >
                                <Check className="h-3 w-3 text-emerald-500" />
                                {name}
                            </span>
                        ))}
                    </div>
                </article>
            </div>

            <p className="text-xs text-slate-500">
                By creating this project you will be initialized as the owner. Module configuration
                can be adjusted later in project settings.
            </p>
        </div>
    );

    // --- main render ---

    return (
        <div className="container mx-auto space-y-6">
            {/* Header — matches the project list gradient header */}
            <div className="relative rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#1f2a44] to-[#0f766e] p-4 sm:p-6 md:p-8 overflow-hidden">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDE4YzMuMzE0IDAgNi0yLjY4NiA2LTZWMGM0LjQxOCAwIDgtMy41ODIgOC04aC0yYzAgMy4zMTQtMi42ODYgNi02IDZzLTYtMi42ODYtNi02SDM2eiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1.5">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg sm:rounded-xl bg-white/15 backdrop-blur-sm border border-white/20">
                                <Building2 className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                            </div>
                            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-white">
                                New Project
                            </h1>
                        </div>
                        <p className="text-white/70 text-xs sm:text-sm max-w-xl leading-relaxed">
                            Set up a new workspace with the modules your business needs.
                        </p>
                    </div>

                    {renderStepIndicator()}
                </div>
            </div>

            {/* Body */}
            <form onSubmit={handleSubmit(onSubmit as any)}>
                <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
                    {step === 0 && renderStep1()}
                    {step === 1 && renderStep2()}
                    {step === 2 && renderStep3()}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between mt-4">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={goBack}
                        disabled={step === 0 || isSubmitting}
                        className={cn(step === 0 && "invisible")}
                    >
                        <ChevronLeft className="mr-1 h-4 w-4" />
                        Back
                    </Button>

                    <div className="flex items-center gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => navigate("/dash/projects")}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>

                        {step < 2 ? (
                            <Button
                                type="button"
                                onClick={goNext}
                                className="bg-gradient-to-r from-[#1f2a44] to-[#0f766e] text-white hover:from-[#1f2a44]/90 hover:to-[#0f766e]/90"
                            >
                                Continue
                                <ChevronRight className="ml-1 h-4 w-4" />
                            </Button>
                        ) : (
                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="bg-gradient-to-r from-[#1f2a44] to-[#0f766e] text-white hover:from-[#1f2a44]/90 hover:to-[#0f766e]/90 min-w-[140px]"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Creating...
                                    </>
                                ) : (
                                    "Create Project"
                                )}
                            </Button>
                        )}
                    </div>
                </div>
            </form>
        </div>
    );
}
