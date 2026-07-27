import React from "react";
import type { Account } from "@/types/account";
import type { Contact } from "@/types/contact";
import type { Location, SKU } from "@/types/inventory";
import SearchSelect from "../modules/search-select";
import { Store, Search, UserSearch, Filter as FilterIcon, X } from "lucide-react";

interface FilterProps {
    searchQuery?: string | null;
    onSearchQueryChange?: (query: string | null) => void;

    selectedLocationId?: string | null;
    locations?: Location[];
    onLocationChange?: (locationId: string | null) => void;

    selectedContactId?: string | null;
    contacts?: Contact[];
    onContactChange?: (contactId: string | null) => void;

    selectedSKUId?: string | null;
    skus?: SKU[];
    onSKUChange?: (skuId: string | null) => void;

    selectedAccountId?: string | null;
    accounts?: Account[];
    onAccountChange?: (accountId: string | null) => void;

    additionalFilters?: {
        key: string;
        title: string;
        options: { value: string; label: string }[];
        icon?: React.ReactNode;
        selectedValue?: string | null;
        onChange?: (value: string | null) => void;
    }[];

    clearFilters: () => void;
    disabled?: boolean;
}

const Filter: React.FC<FilterProps> = ({
    searchQuery,
    onSearchQueryChange,
    selectedLocationId,
    locations,
    onLocationChange,
    selectedContactId,
    contacts,
    onContactChange,
    selectedSKUId,
    skus,
    onSKUChange,
    selectedAccountId,
    accounts,
    onAccountChange,
    additionalFilters = [],
    clearFilters,
    disabled = false,
}) => {
    const hasActiveFilters =
        !!searchQuery ||
        !!selectedLocationId ||
        !!selectedContactId ||
        !!selectedSKUId ||
        !!selectedAccountId ||
        additionalFilters.some((f) => !!f.selectedValue);

    return (
        <div className="flex flex-col lg:flex-row flex-wrap items-center gap-3 w-full bg-transparent">
            {/* General Search Input (Matches "Search orders..." from image) */}
            {onSearchQueryChange && (
                <div className="flex items-center h-9 w-full md:w-[280px] bg-white border border-gray-400 rounded focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all overflow-hidden">
                    <div className="pl-3 pr-2 flex items-center justify-center text-gray-400">
                        <Search size={16} strokeWidth={2} />
                    </div>
                    <input
                        type="text"
                        value={searchQuery || ""}
                        onChange={(e) => onSearchQueryChange(e.target.value)}
                        placeholder="Search..."
                        className="flex-1 h-full w-full bg-transparent text-sm text-gray-900 placeholder:text-gray-400 border-none focus:outline-none focus:ring-0"
                    />
                </div>
            )}

            {/* Location Select (Matches "All Locations" from image) */}
            {locations && onLocationChange && (
                <div className="flex items-center h-9 w-full md:w-[200px] bg-white border border-gray-400 rounded focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all overflow-hidden">

                    {/* normal select for location */}
                    <select
                        value={selectedLocationId || ""}
                        onChange={(e) => onLocationChange(e.target.value)}
                        className="flex-1 px-2 h-full w-full bg-transparent text-sm text-gray-900 placeholder:text-gray-400 border-none focus:outline-none focus:ring-0 disabled:opacity-50"
                    >
                        <option value="">All Locations</option>
                        {locations.map((loc) => (
                            <option key={loc.id} value={loc.id}>
                                {loc.name}
                            </option>
                        ))}
                    </select>

                </div>
            )}

            {/* Accounts/Store Select (Matches "Main Location" from image) */}
            {accounts && onAccountChange && (
                <div className="flex items-center h-9 w-full md:w-[200px] bg-white border border-gray-400 rounded focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all overflow-hidden">
                    <SearchSelect
                        options={accounts.map((acc) => ({ value: acc.id, label: acc.name }))}
                        value={selectedAccountId || ""}
                        onSelect={onAccountChange}
                        placeholder="All Accounts"
                        icon={<Store size={16} strokeWidth={2.5} className="text-gray-400" />}
                        className="w-full border-none focus:ring-0 bg-transparent text-sm font-medium text-gray-700 placeholder:text-gray-400"
                    />
                </div>
            )}

            {/* Contacts/Customer Search (Matches "Search by customer..." from image) */}
            {contacts && onContactChange && (
                <div className="flex items-center h-9 w-full md:w-[260px] bg-white border border-gray-400 rounded focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all overflow-hidden">
                    <SearchSelect
                        options={contacts.map((c) => ({ value: c.id, label: c.name || "NA" }))}
                        value={selectedContactId || ""}
                        onSelect={onContactChange}
                        placeholder="Search by customer..."
                        icon={<UserSearch size={16} strokeWidth={2.5} className="text-gray-400" />}
                        className="w-full border-none focus:ring-0 bg-transparent text-sm text-gray-900 placeholder:text-gray-400"
                    />
                </div>
            )}

            {skus && onSKUChange && (
                <div className="flex items-center h-9 w-full md:w-[200px] bg-white border border-gray-400 rounded focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all overflow-hidden">
                    <SearchSelect
                        options={skus.map((sku) => ({ value: sku.id, label: sku.name }))}
                        value={selectedSKUId || ""}
                        onSelect={onSKUChange}
                        placeholder="All SKUs"
                        icon={<Search size={16} strokeWidth={2.5} className="text-gray-400" />}
                        className="w-full border-none focus:ring-0 bg-transparent text-sm font-medium text-gray-700 placeholder:text-gray-400"
                    />
                </div>
            )}

            {additionalFilters.map((filter) => (
                <div
                    key={filter.key}
                    className="flex items-center h-9 w-full md:w-[200px] bg-white border border-gray-400 rounded focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all overflow-hidden"
                >
                    {/* normal html select - same ui*/}
                    <select
                        value={filter.selectedValue || ""}
                        onChange={(e) => filter.onChange?.(e.target.value || null)}
                        disabled={disabled}
                        className="w-full px-2 h-full bg-transparent text-sm font-medium text-gray-700 placeholder:text-gray-400 border-none focus:outline-none focus:ring-0"
                    >
                        {filter.options.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>
            ))}

            {/* Primary Filter Button (Matches exactly to image_b2c79b.png) */}
            <button
                disabled={disabled}
                className="flex items-center justify-center gap-2 h-9 px-4 ml-auto lg:ml-0 bg-[#004D40] text-white hover:bg-[#00382E] text-sm font-semibold rounded shadow-sm border border-transparent focus:outline-none focus:ring-2 focus:ring-[#0052CC] focus:ring-offset-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <FilterIcon size={16} strokeWidth={2.5} />
                Filter
            </button>

            {/* Clear Filters (Subtle text button, only shows when needed) */}
            {hasActiveFilters && (
                <button
                    onClick={clearFilters}
                    disabled={disabled}
                    className="flex items-center gap-1.5 h-9 px-3 text-sm font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-gray-200"
                >
                    <X size={14} strokeWidth={2.5} />
                    Clear
                </button>
            )}
        </div>
    );
};

export default Filter;
