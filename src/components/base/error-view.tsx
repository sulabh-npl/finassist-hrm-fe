import { NavLink } from "react-router-dom";
import { SearchX, ShieldAlert, AlertCircle, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProjectStatus } from "@/providers/project-provider";

interface ErrorViewProps {
    type: ProjectStatus;
    title?: string;
    message?: string;
    className?: string;
}

export function ErrorView({ type, title, message, className }: ErrorViewProps) {
    const errorConfigs = {
        "404": {
            icon: SearchX,
            errorCode: "404",
            defaultTitle: "Resource Not Found",
            defaultMessage:
                "We couldn't find the project you're looking for. It might have been deleted or the URL is incorrect.",
            accent: "from-indigo-500 to-purple-600",
            lightAccent: "bg-indigo-50/50",
            border: "border-indigo-100",
            shadow: "shadow-indigo-100",
        },
        "403": {
            icon: ShieldAlert,
            errorCode: "403",
            defaultTitle: "Restricted Access",
            defaultMessage:
                "You don't have the required permissions to view this workspace. Please contact your administrator.",
            accent: "from-amber-400 to-orange-600",
            lightAccent: "bg-amber-50/50",
            border: "border-amber-100",
            shadow: "shadow-amber-100",
        },
        error: {
            icon: AlertCircle,
            errorCode: "500",
            defaultTitle: "System Interruption",
            defaultMessage:
                "An unexpected error occurred while connecting to the workspace. Our team has been notified.",
            accent: "from-rose-500 to-red-700",
            lightAccent: "bg-rose-50/50",
            border: "border-rose-100",
            shadow: "shadow-rose-100",
        },
        loading: {
            icon: AlertCircle,
            errorCode: "...",
            defaultTitle: "Syncing",
            defaultMessage: "Please wait while we sync with the workspace data.",
            accent: "from-slate-400 to-slate-600",
            lightAccent: "bg-slate-50/50",
            border: "border-slate-100",
            shadow: "shadow-slate-100",
        },
        ready: {
            icon: AlertCircle,
            errorCode: "200",
            defaultTitle: "Operational",
            defaultMessage: "The workspace is healthy and ready for use.",
            accent: "from-emerald-400 to-teal-600",
            lightAccent: "bg-emerald-50/50",
            border: "border-emerald-100",
            shadow: "shadow-emerald-100",
        },
    };

    const config = errorConfigs[type === "ready" || type === "loading" ? "error" : type];
    const Icon = config.icon;

    return (
        <div
            className={cn(
                "relative flex min-h-[70vh] w-full items-center justify-center overflow-hidden rounded-3xl bg-white p-6",
                className,
            )}
        >
            {/* Background Decorative Elements */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div
                    className={cn(
                        "absolute -top-24 -right-24 h-96 w-96 rounded-full bg-gradient-to-br opacity-10 blur-[100px]",
                        config.accent,
                    )}
                />
                <div
                    className={cn(
                        "absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-gradient-to-tr opacity-5 blur-[100px]",
                        config.accent,
                    )}
                />
            </div>

            <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
                {/* Large Error Code Watermark */}
                <span className="absolute -top-12 select-none text-[12rem] font-black leading-none text-slate-100 opacity-50 transition-all duration-700 sm:-top-16 sm:text-[16rem]">
                    {config.errorCode}
                </span>

                <div
                    className={cn(
                        "relative mb-10 flex h-32 w-32 items-center justify-center rounded-[2.5rem] border bg-white/80 p-8 backdrop-blur-xl transition-all duration-500 hover:rotate-6",
                        config.border,
                        config.shadow,
                    )}
                >
                    <div
                        className={cn(
                            "absolute inset-2 rounded-[2rem] bg-gradient-to-br opacity-10",
                            config.accent,
                        )}
                    />
                    <Icon className="relative h-14 w-14 text-slate-900" />
                </div>

                <div className="text-center">
                    <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                        {title || config.defaultTitle}
                    </h1>
                    <p className="mx-auto mb-12 max-w-md text-balance text-lg font-medium leading-relaxed text-slate-500">
                        {message || config.defaultMessage}
                    </p>
                </div>

                <div className="flex w-full flex-col items-center justify-center gap-4 sm:flex-row">
                    <NavLink
                        to="/dash"
                        className={cn(
                            "group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-slate-900 px-8 py-4 text-base font-bold text-white transition-all hover:scale-[1.02] active:scale-95 sm:w-auto",
                            "shadow-xl shadow-slate-200 hover:shadow-2xl hover:shadow-slate-300",
                        )}
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/5 to-white/0 transition-transform duration-1000 group-hover:translate-x-full" />
                        <ArrowLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
                        Return to Dashboard
                    </NavLink>

                    <button
                        onClick={() => window.location.reload()}
                        className="flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-white px-8 py-4 text-base font-bold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 active:scale-95 sm:w-auto"
                    >
                        Retry Connection
                    </button>
                </div>

                <div className="mt-20 flex items-center gap-6 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
                    <div className="h-px w-8 bg-slate-200" />
                    Fin-Assist Support
                    <div className="h-px w-8 bg-slate-200" />
                </div>
            </div>
        </div>
    );
}
