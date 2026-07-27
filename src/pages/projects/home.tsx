import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw, AlertCircle, TrendingUp, Archive } from "lucide-react";
import { GetProjectStatsAPI, type StatsData } from "./api";
import { useProject } from "../../providers/project-provider";

import { ClockInOutCard } from "@/components/hrm/ClockInOutCard";
import { formatDate } from "@/utils/date";
import { formatAmount } from "@/utils/currency";

type MetricTileProps = {
    label: string;
    value: React.ReactNode;
    subtitle?: string;
    bottomIcon?: React.ReactNode;
    hasDivider?: boolean;
};

// Formats number in South Asian numbering system (Lakhs/Crores)

function formatCount(value: number) {
    return new Intl.NumberFormat("en-US").format(value ?? 0);
}

function MetricTile({ label, value, subtitle, bottomIcon, hasDivider }: MetricTileProps) {
    return (
        <article className="flex flex-col justify-between rounded-sm border border-slate-200 bg-white p-6 shadow-sm">
            <div>
                <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
                    {label}
                </p>
                <div className="mt-4 mb-6">
                    <h3 className="text-4xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                        {value}
                    </h3>
                </div>
            </div>

            {(subtitle || bottomIcon) && (
                <div
                    className={`flex items-center justify-between text-sm text-slate-500 ${hasDivider ? "border-t border-slate-100 pt-4" : ""}`}
                >
                    <span>{subtitle}</span>
                    {bottomIcon}
                </div>
            )}
        </article>
    );
}

export default function ProjectHomePage() {
    const { project, projectId, status, refreshProject, access } = useProject();

    const [stats, setStats] = useState<StatsData | null>(null);
    const [dashboardStatus, setDashboardStatus] = useState<"idle" | "loading" | "ready" | "error">(
        "idle",
    );

    const isAdmin = access?.accessLevel === "OWNER" || access?.accessLevel === "ADMIN";

    useEffect(() => {
        if (!projectId || !isAdmin) return;

        let ignore = false; // 1. Create a flag

        const fetchDashboard = async () => {
            try {
                setDashboardStatus("loading");
                const statsResponse = await GetProjectStatsAPI(projectId);

                // 2. Only update state if this request hasn't been superseded
                if (!ignore) {
                    setStats(statsResponse);
                    setDashboardStatus("ready");
                }
            } catch (error) {
                // 3. Only update error state if not superseded
                if (!ignore) {
                    console.error("Dashboard data fetch failed:", error);
                    setDashboardStatus("error");
                }
            }
        };

        void fetchDashboard();

        // 4. Cleanup function: runs when the component unmounts
        // OR right before the effect runs again.
        return () => {
            ignore = true;
        };
    }, [projectId, isAdmin]);



    // const refreshDashboard = async () => {
    //     await refreshProject();
    //     if (!projectId) return;

    //     try {
    //         setDashboardStatus("loading");
    //         const statsResponse = await GetProjectStatsAPI(projectId);
    //         setStats(statsResponse);
    //         setDashboardStatus("ready");
    //     } catch (error) {
    //         console.error("Dashboard refresh failed:", error);
    //         setDashboardStatus("error");
    //     }
    // };

    if (status === "loading") {
        return (
            <div className="space-y-6 max-w-6xl mx-auto bg-slate-50 min-h-screen p-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div className="space-y-2">
                        <Skeleton className="h-10 w-64" />
                        <Skeleton className="h-5 w-48" />
                    </div>
                    <Skeleton className="h-10 w-48" />
                </div>
                <Skeleton className="h-24 w-full rounded-sm" />
                <div className="grid gap-4 md:grid-cols-2">
                    <Skeleton className="h-48 rounded-sm" />
                    <Skeleton className="h-48 rounded-sm" />
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                    <Skeleton className="h-32 rounded-sm" />
                    <Skeleton className="h-32 rounded-sm" />
                    <Skeleton className="h-32 rounded-sm" />
                </div>
            </div>
        );
    }

    if (status === "error" || !project) {
        return (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center max-w-6xl mx-auto mt-6">
                <AlertCircle className="h-10 w-10 text-slate-400" />
                <h2 className="mt-4 text-lg font-semibold text-slate-900">Project Not Found</h2>
                <p className="mt-2 text-sm text-slate-500 max-w-sm">
                    We were unable to load the project details from the current context. Ensure you
                    have the correct permissions.
                </p>
                <Button className="mt-6" onClick={() => void refreshProject()}>
                    <RefreshCw className="mr-2 h-4 w-4" /> Retry Connection
                </Button>
            </div>
        );
    }



    return (
        <section className="text-slate-900 font-sans">
            <div className="space-y-6">
                {/* Header Section */}
                <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-3xl font-semibold tracking-tight">
                                {project.name || "Acme Traders"}
                            </h1>
                            <Badge
                                variant="outline"
                                className={`rounded-sm text-[10px] px-2 py-0.5 tracking-wider uppercase ${
                                    project.status === "ACTIVE"
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-slate-100 text-slate-600"
                                }`}
                            >
                                {project.status || "ACTIVE"}
                            </Badge>
                        </div>
                        <h2 className="mt-2 text-lg font-medium text-slate-700">
                            Financial & Operational Overview
                        </h2>
                        <p className="text-sm text-slate-500 mt-0.5">
                            {formatDate(new Date().toISOString())}
                        </p>
                    </div>

                    <div className="flex items-center"></div>
                </header>

                {/* Metadata Row */}
                <div className="grid grid-cols-1 md:grid-cols-4 bg-white border border-slate-200 rounded-sm">
                    <div className="p-4 border-b md:border-b-0 md:border-r border-slate-200">
                        <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
                            Project ID
                        </p>
                        <p className="mt-1.5 text-sm font-mono text-slate-700 truncate">
                            {project.id || "9a5f3dbe-f3ae-4901-a300-2bb18a7720..."}
                        </p>
                    </div>
                    <div className="p-4 border-b md:border-b-0 md:border-r border-slate-200">
                        <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
                            Domain
                        </p>
                        <p className="mt-1.5 text-sm font-medium text-slate-900">
                            {project.domain || "Unassigned"}
                        </p>
                    </div>
                    <div className="p-4 border-b md:border-b-0 md:border-r border-slate-200">
                        <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
                            Primary Contact
                        </p>
                        <p className="mt-1.5 text-sm font-medium text-slate-900">
                            {project.contact || "+977 9866575475"}
                        </p>
                    </div>
                    <div className="p-4">
                        <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
                            Last Updated
                        </p>
                        <p className="mt-1.5 text-sm font-medium text-slate-900">
                            18 Baisakh 2083{" "}
                            {/* Replace with formatDate(project.updatedAt) if needed */}
                        </p>
                    </div>
                </div>

                {/* Clock In/Out - every staff member on an HRM-enabled project sees this */}
                {project.isHRMEnabled && projectId && <ClockInOutCard projectId={projectId} />}



                {/* KPIs Section - admin/owner only */}
                {isAdmin && (
                <section className="space-y-4">
                    {dashboardStatus === "error" ? (
                        <div className="rounded-sm border border-red-200 bg-red-50 p-6 text-center">
                            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
                            <h3 className="mt-2 text-sm font-semibold text-red-800">
                                Failed to load metrics
                            </h3>
                            {/* <Button
                                variant="outline"
                                className="mt-4 bg-white rounded-sm"
                                onClick={() => void refreshDashboard()}
                            >
                                Try Again
                            </Button> */}
                        </div>
                    ) : (
                        <>
                            {/* Main Financial Metrics */}
                            <div className="grid gap-4 md:grid-cols-2">
                                {dashboardStatus === "loading" ? (
                                    <>
                                        <Skeleton className="h-48 rounded-sm" />
                                        <Skeleton className="h-48 rounded-sm" />
                                    </>
                                ) : (
                                    <>
                                        <MetricTile
                                            label="Cash Balance"
                                            value={
                                                <>{formatAmount(stats?.data.totalCashBalance)}</>
                                            }
                                            subtitle="Available liquidity"
                                            bottomIcon={
                                                <TrendingUp className="h-4 w-4 text-emerald-600" />
                                            }
                                            hasDivider
                                        />
                                        <MetricTile
                                            label="Inventory Value"
                                            value={
                                                <>{formatAmount(stats?.data.totalInventoryValue)}</>
                                            }
                                            subtitle="Current stock"
                                            bottomIcon={
                                                <Archive className="h-4 w-4 text-indigo-500" />
                                            }
                                            hasDivider
                                        />
                                    </>
                                )}
                            </div>

                            {/* Secondary Operational Metrics */}
                            <div className="grid gap-4 md:grid-cols-3">
                                {dashboardStatus === "loading" ? (
                                    <>
                                        <Skeleton className="h-32 rounded-sm" />
                                        <Skeleton className="h-32 rounded-sm" />
                                        <Skeleton className="h-32 rounded-sm" />
                                    </>
                                ) : (
                                    <>
                                        <MetricTile
                                            label="Active Products"
                                            value={formatCount(stats?.data.activeProducts ?? 15)}
                                            subtitle="Listed in catalog"
                                            hasDivider={false}
                                        />
                                        <MetricTile
                                            label="Active Customers"
                                            value={formatCount(stats?.data.activeCustomers ?? 7)}
                                            subtitle="Billed this period"
                                            hasDivider={false}
                                        />
                                        <MetricTile
                                            label="Active Suppliers"
                                            value={formatCount(stats?.data.activeSuppliers ?? 5)}
                                            subtitle="Vetted & approved"
                                            hasDivider={false}
                                        />
                                    </>
                                )}
                            </div>
                        </>
                    )}
                </section>
                )}
            </div>
        </section>
    );
}
