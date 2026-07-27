import { useState } from "react";
import { NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import { HrmAccessProvider } from "@/providers/hrm-access-provider";
import { ProjectProvider } from "@/providers/project-provider";
import ProfileDropdown from "@/components/modules/profile-dropdown";
import DateTime from "@/components/base/DateTime";
import NotificationBell from "@/components/base/NotificationBell";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  LayoutDashboard,
  ClipboardList,
  Calendar,
  Clock,
  FileText,
  DollarSign,
  BarChart2,
  Layers,
  Star,
  MessageSquare,
  BookOpen,
  CheckSquare,
  Gift,
  Menu,
  X,
} from "lucide-react";

// ─── HRM navigation definition ───────────────────────────────────────────────

interface HrmNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const HRM_NAV: HrmNavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "employees", label: "Employees", icon: Users },
  { id: "departments", label: "Departments", icon: Layers },
  { id: "attendance", label: "Attendance", icon: ClipboardList },
  { id: "leaves", label: "Leaves", icon: FileText },
  { id: "shifts", label: "Shifts", icon: Clock },
  { id: "roster", label: "Duty Roster", icon: Calendar },
  { id: "holidays", label: "Holidays", icon: Calendar },
  { id: "overtime", label: "Overtime", icon: Clock },
  { id: "overtime-pay", label: "Overtime Rates", icon: DollarSign },
  { id: "payroll", label: "Payroll", icon: DollarSign },
  { id: "categories", label: "Task Categories", icon: Layers },
  { id: "manual-points", label: "Manual Points", icon: Star },
  { id: "projects", label: "Projects", icon: BookOpen },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "story-points", label: "Story Points", icon: BarChart2 },
  { id: "incentives", label: "Incentives", icon: Gift },
  { id: "suggestions", label: "Suggestions", icon: MessageSquare },
];

// ─── Sidebar ─────────────────────────────────────────────────────────────────

interface SidebarProps {
  projectId: string;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}

function HrmSidebar({
  projectId,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}: SidebarProps) {
  const location = useLocation();
  const basePath = `/hrm/${projectId}`;

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-[#F8F9FA] border-r border-slate-300 dark:border-slate-800 transition-all duration-300 ease-in-out",
          // Desktop
          "lg:static lg:translate-x-0 lg:shadow-none",
          collapsed ? "lg:w-20" : "lg:w-72",
          // Mobile
          mobileOpen
            ? "translate-x-0 w-72"
            : "-translate-x-full lg:translate-x-0",
        )}
      >
        {/* Desktop collapse toggle */}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex absolute -right-3.5 top-5 z-50 h-7 w-7 items-center justify-center rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-3.5 w-3.5" />
          ) : (
            <PanelLeftClose className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Header */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-slate-300 dark:border-slate-800 transition-all",
            collapsed ? "lg:justify-center px-4" : "justify-between px-5",
          )}
        >
          <div
            className={cn(
              "flex items-center gap-3 overflow-hidden",
              collapsed && "lg:justify-center lg:gap-0",
            )}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-sm font-bold text-white">
              H
            </div>
            <div
              className={cn(
                "min-w-0 transition-opacity whitespace-nowrap",
                collapsed ? "lg:hidden" : "block",
              )}
            >
              <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                HRM
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Human Resource Management
              </p>
            </div>
          </div>

          {/* Mobile close */}
          <button
            type="button"
            className="lg:hidden p-1 text-slate-500 hover:text-slate-800"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-0.5"
          aria-label="HRM navigation"
        >
          {HRM_NAV.map((item) => {
            const path = `${basePath}/${item.id}`;
            const isActive =
              location.pathname === path ||
              location.pathname.startsWith(`${path}/`) ||
              location.pathname.startsWith(`${basePath}/${item.id}`);

            return (
              <NavLink
                key={item.id}
                to={path}
                title={collapsed ? item.label : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "group flex relative items-center gap-3 rounded-md cursor-pointer text-sm transition-all duration-200 mb-0.5",
                  collapsed
                    ? "lg:justify-center py-2 px-4 lg:px-0"
                    : "justify-start px-3 py-2",
                  isActive
                    ? "bg-emerald-50 text-emerald-900 font-semibold dark:bg-emerald-500/10 dark:text-emerald-400 ring-1 ring-emerald-100/50 dark:ring-emerald-500/20"
                    : "text-slate-700 font-medium hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100",
                )}
              >
                {isActive && !collapsed && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-emerald-700 dark:bg-emerald-400 rounded-r-full" />
                )}
                <item.icon
                  className={cn(
                    "h-5 w-5 shrink-0 transition-colors duration-200",
                    isActive
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300",
                  )}
                />
                <span
                  className={cn(
                    "truncate whitespace-nowrap",
                    collapsed ? "lg:hidden" : "ml-0.5",
                  )}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

// ─── HRM Layout (sidebar + header + outlet) ───────────────────────────────────

export default function HrmLayout() {
  const { projectId } = useParams<{ projectId: string }>();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!projectId) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-500">
        No project ID configured. Set{" "}
        <code className="mx-1 rounded bg-slate-100 px-1 py-0.5 text-xs">
          VITE_HRM_PROJECT_ID
        </code>{" "}
        in your .env file.
      </div>
    );
  }

  return (
    <ProjectProvider>
      <HrmAccessProvider>
        <div className="flex h-screen w-full overflow-hidden bg-[#fbfcfd] text-slate-900 dark:bg-slate-950 dark:text-slate-50">
          <HrmSidebar
            projectId={projectId}
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
          />

          <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
            {/* Top header */}
            <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-300 bg-white/80 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:px-6">
              <div className="flex items-center gap-3">
                {/* Mobile hamburger */}
                <button
                  type="button"
                  className="lg:hidden p-2 rounded-md text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 hidden sm:block">
                  HRM Workspace
                </span>
              </div>

              <div className="flex items-center gap-4">
                <DateTime />
                <NotificationBell />
                <ProfileDropdown />
              </div>
            </header>

            {/* Page content */}
            <div className="flex-1 overflow-y-auto">
              <div className="px-4 py-4 sm:px-6">
                <Outlet />
              </div>
            </div>
          </main>
        </div>
      </HrmAccessProvider>
    </ProjectProvider>
  );
}
