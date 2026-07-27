import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import type { IconType } from "react-icons";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/use-permissions";
import type { ProjectPermission } from "@/types/project";
import type { ErpModule } from "@/config/pages";
import { useNavigate } from "react-router-dom";

export interface QuickAddItem {
    id: string;
    title: string;
    path: string;
    icon: IconType | React.ElementType;
    group: string;
    description?: string;
    requiredPermission: ProjectPermission;
}

interface QuickAddProps {
    projectId: string;
    modules: ErpModule[];
    basePath: string;
    className?: string;
}

export default function QuickAdd({ projectId, modules, basePath, className }: QuickAddProps) {
    const [open, setOpen] = useState(false);
    const { hasPermission } = usePermissions();

    // toggle in ctrl . or cmd .
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === ".") {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const quickAddItems: QuickAddItem[] = useMemo(() => {
        if (!projectId) return [];

        const visibleModuleIds = new Set(modules.map((module) => module.id));
        const byId = (targetModuleId: string, targetPageId: string) =>
            modules.find((module) => module.id === targetModuleId)?.pages.find(
                (page) => page.id === targetPageId,
            )?.icon;

        const items: QuickAddItem[] = [];

        if (visibleModuleIds.has("sales")) {
            const icon = byId("sales", "new");
            if (icon) {
                items.push({
                    id: "sales/new",
                    title: "New Sale",
                    path: `${basePath}/sales/new`,
                    icon,
                    group: "Sales",
                    description: "Create a new sales order",
                    requiredPermission: "MANAGE_SALE",
                });
            }

            const customerIcon = byId("sales", "customers") || icon;
            if (customerIcon) {
                items.push({
                    id: "sales/customers/add",
                    title: "New Customer",
                    path: `${basePath}/sales/customers?add=true`,
                    icon: customerIcon,
                    group: "Sales",
                    description: "Open customer create dialog",
                    requiredPermission: "MANAGE_CONTACT",
                });
            }

            // income
            const incomeIcon = byId("sales", "income") || icon;
            if (incomeIcon) {
                items.push({
                    id: "sales/income",
                    title: "New Income",
                    path: `${basePath}/sales/income/new`,
                    icon: incomeIcon,
                    group: "Sales",
                    description: "Create a new income",
                    requiredPermission: "MANAGE_SALE",
                })
            }
        }

        if (visibleModuleIds.has("purchases")) {
            const icon = byId("purchases", "new");
            if (icon) {
                items.push({
                    id: "purchases/new",
                    title: "New Purchase",
                    path: `${basePath}/purchases/new`,
                    icon,
                    group: "Purchases",
                    description: "Create a new purchase order",
                    requiredPermission: "MANAGE_PURCHASE",
                });
            }

            const supplierIcon = byId("purchases", "suppliers") || icon;
            if (supplierIcon) {
                items.push({
                    id: "purchases/suppliers/add",
                    title: "New Supplier",
                    path: `${basePath}/purchases/suppliers?add=true`,
                    icon: supplierIcon,
                    group: "Purchases",
                    description: "Open supplier create dialog",
                    requiredPermission: "MANAGE_CONTACT",
                });
            }

            // expense
            const expenseIcon = byId("purchases", "expense") || icon;
            if (expenseIcon) {
                items.push({
                    id: "purchases/expense",
                    title: "New Expense",
                    path: `${basePath}/purchases/expense/new`,
                    icon: expenseIcon,
                    group: "Purchases",
                    description: "Create a new expense",
                    requiredPermission: "MANAGE_EXPENSE",
                })
            }
        }

        if (visibleModuleIds.has("inventory")) {
            const productIcon = byId("inventory", "create-product");
            if (productIcon) {
                items.push({
                    id: "inventory/create-product",
                    title: "Add Product",
                    path: `${basePath}/inventory/create-product`,
                    icon: productIcon,
                    group: "Inventory",
                    description: "Create a new product",
                    requiredPermission: "MANAGE_PRODUCT",
                });
                items.push({
                    id: "inventory/categories",
                    title: "Add Category",
                    path: `${basePath}/inventory/categories?add=true`,
                    icon: productIcon,
                    group: "Inventory",
                    description: "Create a new product category",
                    requiredPermission: "MANAGE_CATEGORY",
                });
            }

            const transferIcon = byId("inventory", "transfers") || productIcon;
            if (transferIcon) {
                items.push({
                    id: "inventory/transfers/new",
                    title: "New Stock Transfer",
                    path: `${basePath}/inventory/transfers/new`,
                    icon: transferIcon,
                    group: "Inventory",
                    description: "Create an inventory transfer",
                    requiredPermission: "MANAGE_INVENTORY",
                });
            }

            const adjustmentIcon = byId("inventory", "adjustments") || transferIcon;
            if (adjustmentIcon) {
                items.push({
                    id: "inventory/adjustments/new",
                    title: "New Stock Adjustment",
                    path: `${basePath}/inventory/adjustments/new`,
                    icon: adjustmentIcon,
                    group: "Inventory",
                    description: "Create a stock adjustment entry",
                    requiredPermission: "MANAGE_INVENTORY",
                });
            }
        }

        if (visibleModuleIds.has("accounting")) {
            const accountIcon = byId("accounting", "accounts");
            if (accountIcon) {
                items.push({
                    id: "accounting/accounts/add",
                    title: "New Account",
                    path: `${basePath}/accounting/accounts?add=true`,
                    icon: accountIcon,
                    group: "Accounting",
                    description: "Open account create dialog",
                    requiredPermission: "MANAGE_ACCOUNT",
                });
            }

            const journalIcon = byId("accounting", "journals") || accountIcon;
            if (journalIcon) {
                items.push({
                    id: "accounting/journals/new",
                    title: "New Journal Entry",
                    path: `${basePath}/accounting/journals/new`,
                    icon: journalIcon,
                    group: "Accounting",
                    description: "Create a journal voucher",
                    requiredPermission: "MANAGE_JOURNAL_ENTRY",
                });
            }

            const paymentIcon = byId("accounting", "payments") || journalIcon;
            if (paymentIcon) {
                items.push({
                    id: "accounting/payments/new",
                    title: "New Payment",
                    path: `${basePath}/accounting/payments/new`,
                    icon: paymentIcon,
                    group: "Accounting",
                    description: "Record a payment",
                    requiredPermission: "MANAGE_QUICK_PAYMENT",
                });
            }

            const chequeIcon = byId("accounting", "cheques") || paymentIcon;
            if (chequeIcon) {
                items.push({
                    id: "accounting/cheques/new",
                    title: "New Cheque",
                    path: `${basePath}/accounting/cheques/new`,
                    icon: chequeIcon,
                    group: "Accounting",
                    description: "Issue or receive a cheque",
                    requiredPermission: "MANAGE_CHEQUE",
                });
            }
        }

        return items;
    }, [basePath, projectId, modules]);

    const groupedItems = useMemo(() => {
        return quickAddItems.reduce(
            (acc, item) => {
                if (!acc[item.group]) acc[item.group] = [];
                if (hasPermission(item.requiredPermission)) {
                    acc[item.group].push(item);
                }
                return acc;
            },
            {} as Record<string, QuickAddItem[]>,
        );
    }, [quickAddItems, hasPermission]);

    const itemsCount = Object.values(groupedItems).reduce((sum, group) => sum + group.length, 0);

    const navigate = useNavigate();

    const handleSelect = (path: string) => {
        navigate(path);
        setOpen(false); // Close popover after selection
    };

    if (itemsCount === 0) {
        return null; // Don't render the button if there are no items to show
    }
    return (
        <div className={cn("relative hidden md:inline-block", className)}>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Open quick add menu"
                        className={cn(
                            "h-9 w-9 transition-all duration-200",
                            open &&
                            "bg-accent text-accent-foreground ring-2 ring-ring ring-offset-1",
                        )}
                    >
                        <Plus
                            className={cn(
                                "h-4 w-4 transition-transform duration-200",
                                open && "rotate-45 text-muted-foreground",
                            )}
                        />
                    </Button>
                </PopoverTrigger>

                <PopoverContent
                    align="start"
                    // Responsive sizing: full width with padding on mobile, fixed wide widths on larger screens
                    className="w-[calc(100vw-2rem)] sm:w-[32rem] md:w-[48rem] max-h-[80vh] overflow-y-auto p-4 z-50 shadow-2xl backdrop-blur-xl"
                >
                    {itemsCount > 0 ? (
                        <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
                            {Object.entries(groupedItems).map(([group, groupItems]) => (
                                <div key={group} className="min-w-0">
                                    <h3 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        {group}
                                    </h3>
                                    <div className="space-y-1">
                                        {groupItems.map((item) => {
                                            const ItemIcon = item.icon;
                                            return (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={() => handleSelect(item.path)}
                                                    className="group flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-all hover:bg-accent focus-visible:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                >
                                                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-background shadow-sm transition-colors group-hover:border-primary/30 group-hover:bg-primary/10 group-active:bg-primary/20">
                                                        <ItemIcon className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary" />
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="truncate text-sm font-medium text-foreground group-hover:text-foreground">
                                                            {item.title}
                                                        </span>
                                                        {item.description && (
                                                            <span className="truncate text-xs text-muted-foreground group-hover:text-muted-foreground/80">
                                                                {item.description}
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                                <Plus className="h-5 w-5 text-muted-foreground" />
                            </div>
                            <div className="text-sm font-medium text-foreground">
                                No quick actions
                            </div>
                            <div className="text-sm text-muted-foreground">
                                There are no actions available right now.
                            </div>
                        </div>
                    )}
                </PopoverContent>
            </Popover>
        </div>
    );
}
