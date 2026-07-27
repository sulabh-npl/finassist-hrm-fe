import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { AlertCircle, CornerDownLeft, FileText, Loader2, Search, X } from "lucide-react";
import type { IconType } from "react-icons";
import {
    FiCreditCard,
    FiFileText,
    FiHash,
    FiPackage,
    FiShoppingCart,
    FiTruck,
    FiUsers,
} from "react-icons/fi";

import { SearchProjectAPI } from "@/pages/projects/api";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/use-permissions";

// --- Types & Constants ---

export interface ProjectPageSearchItem {
    id: string;
    title: string;
    path: string;
    icon?: IconType;
    group: string;
    description?: string;
    isHighlighted?: boolean;
}

interface ProjectPageSearchProps {
    items: ProjectPageSearchItem[];
    onSelect: (path: string) => void;
    projectId?: string;
    placeholder?: string;
    className?: string;
}

type SearchResultKind =
    | "page"
    | "contact"
    | "account"
    | "product"
    | "sale-order"
    | "purchase-order"
    | "journal-entry"
    | "instance";

type SearchDisplayItem = ProjectPageSearchItem & {
    kind: SearchResultKind;
    section: string;
    subtitle?: string;
    skuId?: string;
};

type SearchSection = {
    title: string;
    items: SearchDisplayItem[];
};

const SEARCH_DEBOUNCE_MS = 300;
const MIN_REMOTE_QUERY_LENGTH = 2;
const MAX_PAGE_RESULTS = 6;
const MAX_REMOTE_RESULTS = 4;

const remoteEntityStyles: Record<
    Exclude<SearchResultKind, "page">,
    { title: string; icon: IconType; buildPath: (projectId: string, id: string) => string }
> = {
    contact: {
        title: "Contacts",
        icon: FiUsers,
        buildPath: (p, id) => `/dash/projects/${p}/sales/customers/${id}`,
    },
    account: {
        title: "Accounts",
        icon: FiCreditCard,
        buildPath: (p, id) => `/dash/projects/${p}/accounting/accounts/${id}`,
    },
    product: {
        title: "Products",
        icon: FiPackage,
        buildPath: (p, id) => `/dash/projects/${p}/inventory/products/${id}`,
    },
    "sale-order": {
        title: "Sales Orders",
        icon: FiShoppingCart,
        buildPath: (p, id) => `/dash/projects/${p}/sales/orders/${id}`,
    },
    "purchase-order": {
        title: "Purchase Orders",
        icon: FiTruck,
        buildPath: (p, id) => `/dash/projects/${p}/purchases/orders/${id}`,
    },
    "journal-entry": {
        title: "Journal Entries",
        icon: FiFileText,
        buildPath: (p, id) => `/dash/projects/${p}/accounting/journals/${id}`,
    },
    instance: {
        title: "Serial Numbers",
        icon: FiHash,
        // Opens the serial history dialog (mounted globally in ProjectLayout) over
        // whatever page the user is currently on, rather than navigating away.
        buildPath: (_p, id) => {
            const params = new URLSearchParams(window.location.search);
            params.set("serial", id);
            return `${window.location.pathname}?${params.toString()}`;
        },
    },
};

type SearchProjectResult = Awaited<ReturnType<typeof SearchProjectAPI>>;

// --- Utilities ---

const capitalizeWords = (value: string) =>
    value
        .split(/[\s_-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(" ");

const HighlightMatch = ({ text, query }: { text: string; query: string }) => {
    if (!query) return <>{text}</>;
    const parts = text.split(new RegExp(`(${query})`, "gi"));
    return (
        <>
            {parts.map((part, i) =>
                part.toLowerCase() === query.toLowerCase() ? (
                    <span
                        key={i}
                        className="text-primary font-bold underline decoration-primary/30 underline-offset-2"
                    >
                        {part}
                    </span>
                ) : (
                    part
                ),
            )}
        </>
    );
};

// --- Main Component ---

export function ProjectPageSearch({
    items,
    onSelect,
    projectId,
    placeholder = "Search",
    className,
}: ProjectPageSearchProps) {
    const [query, setQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [remoteResults, setRemoteResults] = useState<SearchProjectResult | null>(null);
    const [searchState, setSearchState] = useState<"idle" | "loading" | "error">("idle");
    const { hasPermission } = usePermissions();

    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const listboxRef = useRef<HTMLDivElement>(null);
    const requestIdRef = useRef(0);

    // Click Outside Handling
    useEffect(() => {
        const handleOutsideClick = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, []);

    // Global Keyboard Shortcut
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "k") {
                event.preventDefault();
                inputRef.current?.focus();
                setIsOpen(true);
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, []);

    // Debounce Query
    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), SEARCH_DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [query]);

    // Remote Fetching
    useEffect(() => {
        if (!projectId || debouncedQuery.length < MIN_REMOTE_QUERY_LENGTH) {
            setRemoteResults(null);
            setSearchState("idle");
            return;
        }

        const requestId = ++requestIdRef.current;
        let active = true;

        setSearchState("loading");

        void SearchProjectAPI(projectId, debouncedQuery)
            .then((response) => {
                if (!active || requestId !== requestIdRef.current) return;
                setRemoteResults(response);
                setSearchState("idle");
            })
            .catch(() => {
                if (!active || requestId !== requestIdRef.current) return;
                setRemoteResults(null);
                setSearchState("error");
            });

        return () => {
            active = false;
        };
    }, [debouncedQuery, projectId]);

    const normalizedQuery = query.trim().toLowerCase();

    // Local Page Filtering
    const pageResults = useMemo(() => {
        if (!normalizedQuery)
            return items.filter((item) => item.isHighlighted).slice(0, MAX_PAGE_RESULTS);
        return items
            .filter((item) =>
                `${item.group} ${item.title} ${item.description || ""}`
                    .toLowerCase()
                    .includes(normalizedQuery),
            )
            .slice(0, MAX_PAGE_RESULTS);
    }, [items, normalizedQuery]);

    // Build Remote Items
    const remoteDisplayItems = useMemo(() => {
        if (!projectId || normalizedQuery.length < MIN_REMOTE_QUERY_LENGTH || !remoteResults)
            return [];

        const collected: SearchDisplayItem[] = [];
        const pushItems = <T extends { id: string }>(
            kind: Exclude<SearchResultKind, "page">,
            values: T[] | null | undefined,
            getTitle: (v: T) => string,
            getDesc?: (v: T) => string | undefined,
            getSub?: (v: T) => string | undefined,
            getSkuId?: (v: T) => string | undefined,
        ) => {
            if (!values?.length) return;
            const style = remoteEntityStyles[kind];
            values.slice(0, MAX_REMOTE_RESULTS).forEach((value) => {
                collected.push({
                    id: `${kind}:${value.id}`,
                    title: getTitle(value),
                    path: style.buildPath(projectId, value.id),
                    icon: style.icon,
                    group: style.title,
                    description: getDesc?.(value),
                    kind,
                    section: style.title,
                    subtitle: getSub?.(value),
                    skuId: getSkuId?.(value),
                });
            });
        };

        if (hasPermission("VIEW_CONTACTS")) {
            pushItems(
                "contact",
                remoteResults.contacts,
                (c) => c.name,
                (c) => c.bio || c.email || undefined,
                (c) => c.code || undefined,
            );
        }
        if (hasPermission("VIEW_ACCOUNTS")) {
            pushItems(
                "account",
                remoteResults.accounts,
                (a) => a.name,
                (a) => a.description || undefined,
                (a) => `${a.code}`,
            );
        }
        if (hasPermission("VIEW_PRODUCTS")) {
            pushItems(
                "product",
                remoteResults.products,
                (p) => p.name,
                (p) => p.description || undefined,
                (p) => p.code || undefined,
                (p) => p.skus?.find((sku) => sku.isActive)?.id || p.skus?.[0]?.id,
            );
        }
        if (hasPermission("VIEW_ORDERS")) {
            pushItems(
                "sale-order",
                remoteResults.sales,
                (o) => o.name || `Sale Order ${o.id.slice(0, 8)}`,
                undefined,
                (o) => (o.status ? capitalizeWords(o.status) : undefined),
            );
            pushItems(
                "purchase-order",
                remoteResults.purchases,
                (o) => o.name || `Purchase Order ${o.id.slice(0, 8)}`,
                undefined,
                (o) => (o.status ? capitalizeWords(o.status) : undefined),
            );
        }
        if (hasPermission("VIEW_JOURNAL_ENTRIES")) {
            pushItems(
                "journal-entry",
                remoteResults.journalEntries,
                (e) => e.name || `Journal Entry ${e.id.slice(0, 8)}`,
                undefined,
                (e) => (e.status ? capitalizeWords(e.status as string) : undefined),
            );
        }
        if (hasPermission("VIEW_INVENTORY")) {
            pushItems(
                "instance",
                remoteResults.instances,
                (i) => `${i.serialNumber} - ${i.sku?.name ?? "Unknown Product"}`,
                (i) => i.sku?.code || undefined,
            );
        }

        return collected;
    }, [normalizedQuery.length, projectId, remoteResults, hasPermission]);

    // Section Generation
    const sections = useMemo<SearchSection[]>(() => {
        if (!normalizedQuery) {
            return [
                {
                    title: "Quick Access",
                    items: pageResults.map((item) => ({
                        ...item,
                        kind: "page",
                        section: "Quick Access",
                    })),
                },
            ];
        }

        const nextSections: SearchSection[] = [];
        if (pageResults.length > 0) {
            nextSections.push({
                title: "Pages",
                items: pageResults.map((item) => ({ ...item, kind: "page", section: "Pages" })),
            });
        }

        const remoteSectionMap = new Map<string, SearchDisplayItem[]>();
        remoteDisplayItems.forEach((item) => {
            const current = remoteSectionMap.get(item.section) || [];
            remoteSectionMap.set(item.section, [...current, item]);
        });

        remoteSectionMap.forEach((sectionItems, title) =>
            nextSections.push({ title, items: sectionItems }),
        );
        return nextSections;
    }, [normalizedQuery, pageResults, remoteDisplayItems]);

    const results = useMemo(() => sections.flatMap((section) => section.items), [sections]);
    const activeResultId = results[selectedIndex]?.id;

    // Reset Selection
    useEffect(() => setSelectedIndex(0), [results]);

    // Scroll Active Item Into View
    useEffect(() => {
        if (!isOpen || results.length === 0) return;
        const activeElement = listboxRef.current?.querySelector(`[data-selected="true"]`);
        if (activeElement) {
            activeElement.scrollIntoView({ block: "nearest" });
        }
    }, [selectedIndex, isOpen, results.length]);

    const handleSelect = useCallback(
        (path: string) => {
            onSelect(path);
            setQuery("");
            setDebouncedQuery("");
            setRemoteResults(null);
            setSearchState("idle");
            setIsOpen(false);
            inputRef.current?.blur();
        },
        [onSelect],
    );

    const clearInput = () => {
        setQuery("");
        inputRef.current?.focus();
    };

    const handleKeyDown = (event: React.KeyboardEvent) => {
        if (!isOpen && event.key !== "Escape") setIsOpen(true);

        switch (event.key) {
            case "ArrowDown":
                event.preventDefault();
                setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
                break;
            case "ArrowUp":
                event.preventDefault();
                setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
                break;
            case "Enter":
                event.preventDefault();
                if (results[selectedIndex]) handleSelect(results[selectedIndex].path);
                break;
            case "Escape":
                event.preventDefault();
                setIsOpen(false);
                inputRef.current?.blur();
                break;
        }
    };

    return (
        <div ref={containerRef} className={cn("relative w-full max-w-2xl font-sans", className)}>
            <div
                className="relative group"
                role="combobox"
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                aria-controls="search-results-listbox"
                aria-owns="search-results-listbox"
            >
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70 transition-colors group-focus-within:text-primary" />
                <Input
                    ref={inputRef}
                    type="text"
                    value={query}
                    placeholder={placeholder}
                    onFocus={() => setIsOpen(true)}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setIsOpen(true);
                    }}
                    onKeyDown={handleKeyDown}
                    aria-activedescendant={
                        isOpen && activeResultId ? `search-item-${activeResultId}` : undefined
                    }
                    aria-autocomplete="list"
                    className="h-11 w-full rounded-md border border-gray-300 bg-background/80 pl-9 pr-24 text-sm backdrop-blur-xl transition-all placeholder:text-muted-foreground focus-visible:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/10"
                />

                <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
                    {query && (
                        <button
                            type="button"
                            onClick={clearInput}
                            className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                            aria-label="Clear search"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                    {searchState === "loading" && !query ? (
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : (
                        <kbd className="hidden h-5 select-none items-center gap-1 rounded border border-border bg-muted/70 px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:flex">
                            <span className="text-xs">⌘</span>K
                        </kbd>
                    )}
                </div>
            </div>

            {isOpen && (
                <div className="absolute left-0 right-0 top-[3.35rem] z-50 overflow-hidden rounded-2xl border border-border/70 bg-popover text-popover-foreground shadow-2xl backdrop-blur-xl animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95">
                    {results.length > 0 ? (
                        <div
                            ref={listboxRef}
                            id="search-results-listbox"
                            role="listbox"
                            className="max-h-104 overflow-y-auto p-2"
                        >
                            {sections.map((section) => (
                                <div key={section.title} className="mb-3 last:mb-0">
                                    <div
                                        className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground"
                                        aria-hidden="true"
                                    >
                                        <span>{section.title}</span>
                                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium tracking-normal">
                                            {section.items.length}
                                        </span>
                                    </div>

                                    <div className="space-y-1">
                                        {section.items.map((item) => {
                                            const flatIndex = results.findIndex(
                                                (result) => result.id === item.id,
                                            );
                                            const isSelected = flatIndex === selectedIndex;
                                            const ItemIcon = item.icon;
                                            const ledgerPath =
                                                item.kind === "product" && item.skuId
                                                    ? `/dash/projects/${projectId}/reports/stock-ledger?skuId=${encodeURIComponent(item.skuId)}`
                                                    : null;

                                            return (
                                                <div
                                                    key={item.id}
                                                    className={cn(
                                                        "group flex w-full items-stretch gap-2 rounded-xl px-1 py-0.5 text-sm transition-all",
                                                        isSelected
                                                            ? "bg-blue-900 text-primary-foreground shadow-sm"
                                                            : "text-foreground hover:bg-muted/70",
                                                    )}
                                                    onMouseEnter={() => setSelectedIndex(flatIndex)}
                                                >
                                                    <button
                                                        id={`search-item-${item.id}`}
                                                        role="option"
                                                        aria-selected={isSelected}
                                                        data-selected={isSelected}
                                                        type="button"
                                                        onMouseDown={(event) => {
                                                            event.preventDefault(); // Prevents input from losing focus
                                                            handleSelect(item.path);
                                                        }}
                                                        className="flex min-w-0 flex-1 items-center justify-between rounded-[0.7rem] px-2.5 py-2.5 text-left focus:outline-none"
                                                    >
                                                        <div className="flex min-w-0 items-center gap-3 overflow-hidden">
                                                            <span
                                                                className={cn(
                                                                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                                                                    isSelected
                                                                        ? "border-white/15 bg-white/10 text-primary-foreground"
                                                                        : "border-border/70 bg-background text-muted-foreground",
                                                                )}
                                                            >
                                                              {ItemIcon &&  <ItemIcon className="h-4 w-4" />}
                                                            </span>
                                                            <div className="flex min-w-0 flex-col overflow-hidden">
                                                                <span className="truncate font-medium leading-5">
                                                                    <HighlightMatch
                                                                        text={item.title}
                                                                        query={query}
                                                                    />
                                                                </span>
                                                                <span
                                                                    className={cn(
                                                                        "truncate text-xs",
                                                                        isSelected
                                                                            ? "text-primary-foreground/80"
                                                                            : "text-muted-foreground",
                                                                    )}
                                                                >
                                                                    {item.description ? (
                                                                        <HighlightMatch
                                                                            text={item.description}
                                                                            query={query}
                                                                        />
                                                                    ) : (
                                                                        item.group
                                                                    )}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="flex shrink-0 items-center gap-2 pl-3">
                                                            {item.subtitle ? (
                                                                <span
                                                                    className={cn(
                                                                        "hidden max-w-44 truncate rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline-flex",
                                                                        isSelected
                                                                            ? "bg-white/12 text-primary-foreground/85"
                                                                            : "bg-muted text-muted-foreground",
                                                                    )}
                                                                >
                                                                    {item.subtitle}
                                                                </span>
                                                            ) : null}
                                                            {isSelected && (
                                                                <CornerDownLeft className="h-4 w-4 shrink-0 opacity-80" />
                                                            )}
                                                        </div>
                                                    </button>
                                                    <div className="flex items-center">
                                                        {ledgerPath ? (
                                                            <button
                                                                type="button"
                                                                onMouseDown={(event) => {
                                                                    event.preventDefault();
                                                                    handleSelect(ledgerPath);
                                                                }}
                                                                className="inline-flex shrink-0 items-center rounded-[0.7rem] border border-border/70 bg-background/70 px-3 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                                                            >
                                                                View Ledger
                                                            </button>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center px-5 py-8 text-center sm:py-12">
                            {searchState === "loading" ? (
                                <>
                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/70 bg-muted/50 animate-pulse">
                                        <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
                                    </div>
                                    <p className="mt-4 text-sm font-medium text-foreground">
                                        Searching records...
                                    </p>
                                </>
                            ) : (
                                <>
                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/70 bg-muted/50">
                                        {searchState === "error" ? (
                                            <AlertCircle className="h-5 w-5 text-destructive" />
                                        ) : (
                                            <FileText className="h-5 w-5 text-muted-foreground" />
                                        )}
                                    </div>
                                    <p className="mt-4 text-sm font-medium text-foreground">
                                        {searchState === "error"
                                            ? "Search temporarily unavailable"
                                            : "No results found"}
                                    </p>
                                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                        {searchState === "error"
                                            ? "We couldn't load project search results right now. Try again in a moment."
                                            : normalizedQuery.length < MIN_REMOTE_QUERY_LENGTH &&
                                                projectId
                                                ? "Type at least 2 characters to search pages and project records."
                                                : `We couldn't find anything matching "${query}".`}
                                    </p>
                                </>
                            )}
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/45 px-4 py-2 text-[10px] text-muted-foreground sm:text-xs">
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="flex items-center gap-1.5">
                                <kbd className="rounded border border-border bg-background px-1.5 font-mono shadow-sm">
                                    ↑
                                </kbd>
                                <kbd className="rounded border border-border bg-background px-1.5 font-mono shadow-sm">
                                    ↓
                                </kbd>
                                <span>Navigate</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                                <kbd className="rounded border border-border bg-background px-1.5 font-mono shadow-sm">
                                    ↵
                                </kbd>
                                <span>Select</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                                <kbd className="rounded border border-border bg-background px-1.5 font-mono shadow-sm">
                                    esc
                                </kbd>
                                <span>Close</span>
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
