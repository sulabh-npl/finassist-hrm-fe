import { NavLink, Outlet } from "react-router-dom";
import { FolderKanban, Inbox, LogOut, UserCircle2 } from "lucide-react";
import { useAuth } from "../providers/auth-provider";
import { cn } from "../lib/utils";

const navItems = [
    { to: "/dash", label: "Projects", icon: FolderKanban },
    { to: "/dash/invites", label: "Invites", icon: Inbox },
    { to: "/dash/profile", label: "Profile", icon: UserCircle2 },
] as const;

export default function DashLayout() {
    const { user } = useAuth();

    return (
        <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900">
            <aside className="hidden h-screen w-70 shrink-0 overflow-hidden border-r border-slate-200 bg-white lg:flex lg:flex-col">
                <div className="border-b border-slate-200 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Fin-Assist Workspace
                    </p>
                    <h1 className="mt-1 text-lg font-semibold text-slate-900">Dashboard</h1>
                </div>

                <nav className="flex-1 overflow-y-auto p-3" aria-label="Dashboard navigation">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === "/dash"}
                            className={({ isActive }) =>
                                cn(
                                    "mb-1 flex items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-sm transition-colors",
                                    "text-slate-700 hover:bg-slate-100",
                                    isActive && "border-slate-200 bg-slate-100 text-slate-900",
                                )
                            }
                        >
                            <item.icon className="h-4 w-4" />
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="border-t border-slate-200 p-3">
                    <NavLink
                        to="/dash/profile"
                        className="mb-2 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100"
                    >
                        <img
                            src={
                                user?.avatar ||
                                "https://api.dicebear.com/7.x/initials/svg?seed=User"
                            }
                            alt="Profile"
                            className="h-8 w-8 rounded-full border border-slate-200 object-cover"
                        />
                        <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">
                                {user?.name || "Profile"}
                            </p>
                            <p className="truncate text-xs text-slate-500">Manage account</p>
                        </div>
                    </NavLink>

                    <NavLink
                        to="/auth/logout"
                        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600 transition-colors hover:bg-red-50"
                    >
                        <LogOut className="h-4 w-4" />
                        <span>Logout</span>
                    </NavLink>
                </div>
            </aside>

            <main className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden relative">
                <div className="min-h-0 flex-1 overflow-y-auto pb-20 lg:pb-0">
                    <div className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
                        <Outlet />
                    </div>
                </div>

                {/* Bottom Navigation for Mobile Devices (< lg) */}
                <div
                    className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/80 backdrop-blur-md px-6 py-2.5 lg:hidden shadow-[0_-4px_20px_rgba(0,0,0,0.04)]"
                    style={{ paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))" }}
                >
                    <nav
                        className="flex items-center justify-around max-w-md mx-auto"
                        aria-label="Mobile navigation"
                    >
                        {navItems.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.to === "/dash"}
                                className={({ isActive }) =>
                                    cn(
                                        "flex flex-col items-center gap-1 py-1 px-3 text-[10px] sm:text-xs font-semibold transition-all duration-200 rounded-xl relative",
                                        isActive
                                            ? "text-[#0f766e]"
                                            : "text-slate-500 hover:text-slate-800",
                                    )
                                }
                            >
                                {({ isActive }) => (
                                    <>
                                        <item.icon
                                            className={cn(
                                                "h-5 w-5 transition-transform duration-200",
                                                isActive && "scale-110 text-[#0f766e]",
                                            )}
                                        />
                                        <span>{item.label}</span>
                                        {isActive && (
                                            <span className="absolute -bottom-1 left-1/2 h-1 w-5 -translate-x-1/2 rounded-full bg-[#0f766e] transition-all duration-300" />
                                        )}
                                    </>
                                )}
                            </NavLink>
                        ))}
                    </nav>
                </div>
            </main>
        </div>
    );
}
