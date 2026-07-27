import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationInfo } from "@/types/utils";

interface PaginationFooterProps {
    pagination: PaginationInfo;
    onPageChange: (page: number) => void;
    pageSizeOptions?: number[];
    onPageSizeChange?: (size: number) => void;
    entityName?: string;
}

export default function PaginationFooter({
    pagination,
    onPageChange,
    pageSizeOptions = [10, 25, 50, 100],
    onPageSizeChange,
    entityName = "entries",
}: PaginationFooterProps) {
    // Calculate ranges safely
    const startEntry = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
    const endEntry = Math.min(pagination.page * pagination.limit, pagination.total);

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 w-full bg-transparent py-1 px-2">
            {/* Left Section: Stats */}
            <div className="order-2 sm:order-1 text-sm text-gray-500">
                Showing <span className="font-semibold text-gray-900">{startEntry}</span> to{" "}
                <span className="font-semibold text-gray-900">{endEntry}</span> of{" "}
                <span className="font-semibold text-gray-900">{pagination.total}</span> {entityName}
            </div>

            {/* Right Section: Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3 order-1 sm:order-2">
                {/* Page Size Selector */}
                {onPageSizeChange && (
                    <div className="flex items-center gap-2">
                        <label className="hidden lg:block text-sm font-medium text-gray-500">
                            Rows per page
                        </label>
                        <div className="flex items-center h-8 bg-white border border-gray-400 rounded focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all overflow-hidden">
                            <select
                                value={pagination.limit}
                                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                                className="h-full w-full pl-3 pr-8 py-0 bg-transparent text-sm font-medium text-gray-700 border-none focus:outline-none focus:ring-0 cursor-pointer appearance-none"
                                style={{
                                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%239CA3AF'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                                    backgroundRepeat: "no-repeat",
                                    backgroundPosition: "right 0.5rem center",
                                    backgroundSize: "1rem",
                                }}
                            >
                                {pageSizeOptions.map((size) => (
                                    <option key={size} value={size}>
                                        {size}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                {/* Navigation Buttons */}
                <nav className="flex items-center gap-2" aria-label="Pagination">
                    <button
                        onClick={() => onPageChange(pagination.page - 1)}
                        disabled={pagination.page <= 1}
                        aria-label="Previous Page"
                        className="flex items-center justify-center gap-1 h-8 px-3 bg-white border border-gray-400 text-gray-700 text-sm font-medium rounded hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                        <ChevronLeft size={16} strokeWidth={2.5} className="sm:mr-0.5" />
                        <span className="hidden sm:inline-block">Previous</span>
                    </button>

                    <div className="hidden md:flex items-center px-2 text-sm font-medium text-gray-500">
                        Page{" "}
                        <span className="text-gray-900 font-semibold mx-1">{pagination.page}</span>{" "}
                        of{" "}
                        <span className="text-gray-900 font-semibold mx-1">
                            {pagination.totalPages}
                        </span>
                    </div>

                    <button
                        onClick={() => onPageChange(pagination.page + 1)}
                        disabled={pagination.page >= pagination.totalPages}
                        aria-label="Next Page"
                        className="flex items-center justify-center gap-1 h-8 px-3 bg-white border border-gray-400 text-gray-700 text-sm font-medium rounded hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                        <span className="hidden sm:inline-block">Next</span>
                        <ChevronRight size={16} strokeWidth={2.5} className="sm:ml-0.5" />
                    </button>
                </nav>
            </div>
        </div>
    );
}
