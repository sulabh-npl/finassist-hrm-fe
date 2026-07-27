import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { getERPModules, filterHrmPages, isProjectAdmin } from "../config/pages";
import { useProject } from "../providers/project-provider";
import { useHrmAccess } from "../providers/hrm-access-provider";


import { useToast } from "@/hooks/use-toast";
import { ErrorView } from "@/components/base/error-view";
import {
    ProjectPageSearch,
    type ProjectPageSearchItem,
} from "../components/modules/project-page-search";
import ProfileDropdown from "@/components/modules/profile-dropdown";
import QuickAdd from "@/components/modules/quick-add";
import ProjectLayoutSidebar from "@/components/modules/sidebar";
import DateTime from "@/components/base/DateTime";
import NotificationBell from "@/components/base/NotificationBell";
import Hamburger from "@/components/modules/hamburger";

import HelpDialog from "@/components/base/HelpDialog";
import { useStaffSocket } from "@/pages/projects/kitchen/useStaffSocket";
import { getMyKitchenDashboard } from "@/pages/projects/kitchen/kitchens/api";
import { SerialHistoryDialog } from "@/components/modules/serial-history-dialog";


export function ProjectLayout() {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { project, projectId, status, access, isFullScreen } = useProject();
    const { can: hrmCan, me } = useHrmAccess();
    const { toast } = useToast();

    // Live "your item is ready" push, whenever this staff member has an HRM
    // identity on a kitchen-enabled project - stays connected across the
    // whole session, not just while on a particular page.
    const handleStaffMessage = useCallback(
        (msg: { event: string; kitchen_item_name?: string; table_label?: string | null }) => {
            if (msg.event === "item_ready_for_you") {
                toast({
                    title: "Item ready for delivery",
                    description: `${msg.kitchen_item_name || "An item"} is ready${
                        msg.table_label ? ` for ${msg.table_label}` : ""
                    } - check Your Deliveries.`,
                });
            }
        },
        [toast],
    );

    useStaffSocket({
        staffId: me?.employeeId ?? null,
        onMessage: handleStaffMessage,
        enabled: Boolean(project?.isKitchenEnabled && me?.employeeId),
    });

    // A non-admin/owner who supervises a kitchen should only see one link in
    // the Kitchen module - their own kitchen's detail page - not the full
    // kitchens/kitchen-items/orders/reports set (see RestrictToMyKitchen for
    // the corresponding route-level enforcement).
    const [myKitchenId, setMyKitchenId] = useState<string | null>(null);
    useEffect(() => {
        if (isProjectAdmin(access) || !projectId || !me?.employeeId || !project?.isKitchenEnabled) {
            setMyKitchenId(null);
            return;
        }
        getMyKitchenDashboard(projectId, me.employeeId)
            .then((dash) => setMyKitchenId(dash?.supervising_kitchens?.[0]?.id ?? null))
            .catch(() => setMyKitchenId(null));
    }, [access, projectId, me?.employeeId, project?.isKitchenEnabled]);

    const pathSegments = location.pathname.split("/").filter(Boolean);
    const moduleId = pathSegments[3] ?? "";
    const pageId = pathSegments[4] ?? "";
    const nestedPageId = pathSegments.slice(4).join("/");

    const basePath = `/dash/projects/${projectId}`;

    // Redirect to home if sitting at the module root
    const normalizedPath = location.pathname.replace(/\/+$/, "") || "/";
    const normalizedBasePath = basePath.replace(/\/+$/, "");

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
      const projectInitial = useMemo(() => {
    return project?.name ? project.name.slice(0, 1).toUpperCase() : "P";
  }, [project]);

    // Derived state to keep sidebar expanded state in sync with URL changes
    // without triggering a secondary re-render
    const [expanded, setExpanded] = useState<string | null>(moduleId || null);
    const [prevModuleId, setPrevModuleId] = useState<string>(moduleId);

    if (moduleId !== prevModuleId) {
        setPrevModuleId(moduleId);
        setExpanded(moduleId || null);
    }

    const ERP_MODULES = useMemo(() => {
        if (!project || !access) return [];
        // Hide HRM pages the user lacks permission for (menu, search, quick-add).
        const modules = filterHrmPages(getERPModules(project, access), hrmCan);
        if (!myKitchenId) return modules;
        return modules.map((module) =>
            module.id === "kitchen"
                ? {
                      ...module,
                      pages: [
                          {
                              id: `kitchens/detail/${myKitchenId}`,
                              title: "My Kitchen",
                              description: "Your kitchen's live order board and EOD report.",
                              icon: module.icon,
                          },
                      ],
                  }
                : module,
        );
    }, [access, project, hrmCan, myKitchenId]);

    const searchItems: ProjectPageSearchItem[] = useMemo(() => {
        if (!projectId) return [];

        return ERP_MODULES.flatMap((module) =>
            module.pages.map((page) => ({
                id: `${module.id}/${page.id}`,
                title: module.isStandalone ? module.title : page.title,
                description: page.description,
                isHighlighted: page.isHighlighted,
                path: `${basePath}/${module.id}/${page.id}`,
                icon: module.isStandalone ? module.icon : page.icon,
                group: module.isStandalone ? "General" : module.title,
            })),
        );
    }, [basePath, projectId, ERP_MODULES]);

    const handleModuleClick = useCallback(
        (module: (typeof ERP_MODULES)[0]) => {
            if (sidebarCollapsed && window.innerWidth >= 1024) {
                if (module.pages && module.pages.length > 0) {
                    navigate(`${basePath}/${module.id}/${module.pages[0].id}`);
                    setExpanded(module.id);
                }
                return;
            }

            setExpanded((prev) => (prev === module.id ? null : module.id));
        },
        [sidebarCollapsed, basePath, navigate],
    );

    const handlePageSelect = useCallback(
        (path: string) => {
            navigate(path);
        },
        [navigate],
    );

    if (normalizedPath === normalizedBasePath) {
        return <Navigate to={`${basePath}/hrm/dashboard`} replace />;
    }

  
return (
        <div className="flex h-screen w-full overflow-hidden bg-[#fbfcfd] text-slate-900 dark:bg-slate-950 dark:text-slate-50">
            {
                !isFullScreen && (
                    <ProjectLayoutSidebar
                        handleModuleClick={handleModuleClick}
                        setSidebarCollapsed={setSidebarCollapsed}
                        sidebarCollapsed={sidebarCollapsed}
                        expanded={expanded}
                        moduleId={moduleId}
                        pageId={pageId}
                        nestedPageId={nestedPageId}
                        visibleModules={ERP_MODULES}
                    />
                )
            }

            <main className="relative flex min-w-0 flex-1 flex-col">
                {
                    !isFullScreen && (
                        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-300 px-4 backdrop-blur-md dark:border-slate-800 sm:px-6">
                            {/* Mobile-only: home icon + project name/subtitle */}
                            <NavLink
                                to={`${basePath}/hrm/dashboard`}
                                className="flex items-center gap-3 min-w-0 lg:hidden"
                            >
                              <div className="shrink-0 flex items-center justify-center ring-2 ring-transparent group-hover:ring-slate-200 dark:group-hover:ring-slate-700 rounded-xl transition-all">
            {project?.logo ? (
              <img
                src={project.logo}
                alt={project.name || "Project Logo"}
                className="h-9 w-9 rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-900 text-sm font-bold text-white">
                {projectInitial}
              </div>
            )}
          </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                        {project?.name ?? "Workspace"}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                       HRM
                                    </p>
                                </div>
                            </NavLink>

                            {/* Desktop: search + quick add */}
                            <div className="hidden lg:flex min-w-0 flex-1 items-center gap-3">
                                <div className="hidden w-full max-w-md md:block">
                                    <ProjectPageSearch
                                        items={searchItems}
                                        projectId={projectId ?? undefined}
                                        onSelect={handlePageSelect}
                                    />
                                </div>
                                <QuickAdd projectId={projectId || ""} modules={ERP_MODULES} basePath={basePath} />
                            </div>

                            {/* Right side: trimmed on mobile, full set on desktop */}
                            <div className="flex items-center gap-3 lg:gap-5">
                                <div className="hidden lg:flex items-center gap-5">
                                    <DateTime />
                                    <HelpDialog />
                                </div>
                                <NotificationBell />
                                <ProfileDropdown />
                            </div>
                        </header>
                    )
                }

                <div className={`flex-1 w-full ${isFullScreen ? "overflow-hidden h-full" : "overflow-y-auto"}`}>
                    <div className={isFullScreen ? "h-full w-full" : "px-4 py-4 sm:px-6"}>
                        {status === "ready" || status === "loading" ? (
                            <Outlet />
                        ) : (
                            <ErrorView type={status} />
                        )}
                    </div>
                </div>
            </main>
            <Hamburger />
            <SerialHistoryDialog
                instanceId={searchParams.get("serial")}
                onClose={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete("serial");
                    setSearchParams(next, { replace: true });
                }}
            />
        </div>
    );
}
