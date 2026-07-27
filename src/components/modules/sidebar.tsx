import type { ErpModule, ErpPage } from "@/config/pages";
import { cn } from "@/lib/utils";
import { useProject } from "@/providers/project-provider";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { hasProjectPermissions, isProjectAdmin } from "@/config/pages";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import {
  FiUsers,
  FiCalendar,
  FiBox,
 
} from "react-icons/fi";
import {  MdPayments } from "react-icons/md";

import type { IconType } from "react-icons";
import { LuChartBarBig } from "react-icons/lu";
interface SidebarProps {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (state: boolean) => void;

  expanded: string | null;
  moduleId: string;
  handleModuleClick: (s: ErpModule) => void;
  pageId: string;
  nestedPageId: string;

  visibleModules: ErpModule[];
}

const SECTION_ICONS: Record<string, IconType> = {
  People: FiUsers,
  Time: FiCalendar,
  Work: FiBox,
  Payroll: MdPayments,
  Rewards: LuChartBarBig,
};

const ProjectLayoutSidebar = ({
  sidebarCollapsed,
  setSidebarCollapsed,
  expanded,
  moduleId,
  handleModuleClick,
 
  nestedPageId,
  visibleModules: visibleModulesRaw,
}: SidebarProps) => {
  const location = useLocation();
  const { project, status, projectId, access } = useProject();
  const { can: hrmCan } = useHrmAccess();
  const basePath = `/dash/projects/${projectId}`;
  const projectInitial = useMemo(() => {
    return project?.name ? project.name.slice(0, 1).toUpperCase() : "P";
  }, [project]);

  const visibleModules = useMemo(() => {
    const canSeePage = (page: ErpPage) => {
      // HRM pages are gated by HRM permissions; base HRM pages have none.
      if (page.hrmPermission && !hrmCan(page.hrmPermission)) {
        return false;
      }

      if (page.adminOnly) {
        return isProjectAdmin(access);
      }

      if (!page.requiredPermission) {
        return true;
      }

      return hasProjectPermissions(access, page.requiredPermission);
    };

    return visibleModulesRaw
      .map((module) => {
        if (module.adminOnly && !isProjectAdmin(access)) {
          return null;
        }

        const pages = module.pages.filter(canSeePage);

        if (!module.isStandalone && pages.length === 0) {
          return null;
        }

        return {
          ...module,
          pages,
        };
      })
      .filter((module): module is ErpModule => module !== null);
  }, [access, visibleModulesRaw, hrmCan]);

  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(
    new Set(),
  );

  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <aside
      className={cn(
        "hidden lg:flex fixed inset-y-0 left-0 z-50 h-full flex-col bg-[#F8F9FA] border-r border-slate-300 dark:border-slate-800 transition-all duration-300 ease-in-out lg:static lg:translate-x-0 lg:shadow-none",
        sidebarCollapsed ? "lg:w-20" : "lg:w-72",
      )}
    >
      {/* Floating Desktop Toggle Button */}
      <button
        type="button"
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        className="hidden lg:flex absolute -right-3.5 top-5 z-50 h-7 w-7 items-center justify-center rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all"
        title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {sidebarCollapsed ? (
          <PanelLeftOpen className="h-3.5 w-3.5" />
        ) : (
          <PanelLeftClose className="h-3.5 w-3.5" />
        )}
      </button>

      {/* Sidebar Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-slate-300 dark:border-slate-800 transition-all",
          sidebarCollapsed ? "lg:justify-center px-4" : "justify-between px-5",
        )}
      >
        <NavLink
          to={`/dash/projects/${projectId}/hrm/dashboard`}
          className={cn(
            "flex items-center gap-3 overflow-hidden group outline-none",
            sidebarCollapsed && "lg:justify-center lg:gap-0",
          )}
          title="Back to projects"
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

          <div
            className={cn(
              "min-w-0 transition-opacity whitespace-nowrap",
              sidebarCollapsed ? "lg:hidden" : "block",
            )}
          >
            <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
              {status === "ready" ? project?.name : "Loading..."}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              HRM
            </p>
          </div>
        </NavLink>
      </div>

      {/* Navigation */}
      <nav
        className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-1 custom-scrollbar"
        aria-label="Project navigation"
      >
        {visibleModules.map((module) => {
          // 0. RENDER FLATTENED MODULES (e.g. HRM) - skip the parent row,
          // show each page as its own top-level sidebar link.
          if (module.flatten) {
            // Split into ungrouped pages (e.g. Dashboard) and pages with a section
            const ungrouped = module.pages.filter((p) => !p.section);
            const sectionOrder: string[] = [];
            const grouped: Record<string, ErpPage[]> = {};
            module.pages.forEach((p) => {
              if (!p.section) return;
              if (!grouped[p.section]) {
                grouped[p.section] = [];
                sectionOrder.push(p.section);
              }
              grouped[p.section].push(p);
            });

           const renderPageLink = (page: ErpPage, indent = false) => {
    const path = `${basePath}/${module.id}/${page.id}`;
    const isActive =
        module.id === moduleId &&
        (page.id === nestedPageId ||
            (nestedPageId.startsWith(page.id + "/") &&
                !module.pages.some(
                    (p) => p.id !== page.id && nestedPageId.startsWith(p.id),
                )));

    const hasIcon = Boolean(page.icon);

    return (
        <NavLink
            key={`${module.id}-${page.id}`}
            to={path}
            title={sidebarCollapsed ? page.title : undefined}
            className={cn(
                "group flex relative items-center gap-3 rounded-md cursor-pointer transition-all duration-200 mb-1",
                hasIcon ? "text-sm" : "text-[13px]", // smaller when no icon
                sidebarCollapsed
                    ? "lg:justify-center py-2 px-4 lg:px-0"
                    : indent
                      ? "justify-start pl-8 pr-3 py-1.5"
                      : "justify-start px-3 py-2",
                isActive
                    ? "bg-emerald-50 text-emerald-900 font-semibold dark:bg-emerald-500/10 dark:text-emerald-400 ring-1 ring-emerald-100/50 dark:ring-emerald-500/20"
                    : hasIcon
                      ? "text-slate-800 font-medium hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                      : "text-slate-600 font-normal hover:bg-slate-100 hover:text-slate-800 dark:text-slate-500 dark:hover:bg-slate-800/60 dark:hover:text-slate-300", // lighter + non-bold when no icon
            )}
        >
            {isActive && !sidebarCollapsed && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-emerald-700 dark:bg-emerald-400 rounded-r-full" />
            )}

            {page.icon && (
                <page.icon
                    className={cn(
                        "h-5 w-5 shrink-0 transition-colors duration-200",
                        isActive
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-slate-800 group-hover:text-slate-600 dark:group-hover:text-slate-300",
                    )}
                />
            )}

            <span
                className={cn(
                    "truncate whitespace-nowrap",
                    sidebarCollapsed ? "lg:hidden" : hasIcon ? "ml-0" : "ml-2",
                )}
            >
                {page.title}
            </span>
        </NavLink>
    );
};

            return (
              <div key={module.id}>
                {ungrouped.map((page) => renderPageLink(page))}

                {sectionOrder.map((sectionName) => {
                  const sectionKey = `${module.id}-${sectionName}`;
                  const isCollapsed = collapsedSections.has(sectionKey);
                  const pages = grouped[sectionName];
                  const hasActiveChild = pages.some(
                    (page) =>
                      module.id === moduleId &&
                      (page.id === nestedPageId ||
                        nestedPageId.startsWith(page.id + "/")),
                  );
                  const SectionIcon = SECTION_ICONS[sectionName];

                  return (
                    <div key={sectionKey} className="mb-1">
                      <button
                        type="button"
                        onClick={() => toggleSection(sectionKey)}
                        className={cn(
                          "w-full flex items-center justify-between px-3 py-1.5 text-sm font-semibold tracking-wide rounded-md transition-colors",
                          sidebarCollapsed && "lg:hidden",
                          hasActiveChild
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-slate-800 hover:text-slate-600 dark:hover:text-slate-300",
                        )}
                      >
                        <span className="flex items-center gap-3">
                          {SectionIcon && (
                            <SectionIcon className="h-5 w-5 shrink-0" />
                          )}
                          {sectionName}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-transform duration-200",
                            !isCollapsed && "rotate-180",
                          )}
                        />
                      </button>

                      <div
                        className={cn(
                          "grid overflow-hidden transition-all duration-200 ease-in-out",
                          !isCollapsed && !sidebarCollapsed
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0",
                        )}
                      >
                        <div className="min-h-0">
                          {pages.map((page) => renderPageLink(page, true))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          }

          // 1. RENDER STANDALONE LINKS (e.g. Project Home)
          if (module.isStandalone) {
            const page = module.pages[0];
            if (!page) {
              console.warn(
                `Standalone module "${module.id}" has no pages defined.`,
              );
              return null;
            }
            const path = `${basePath}/${module.id}/${page.id}`;
            const isActive =
              location.pathname === path ||
              location.pathname.startsWith(`${basePath}/${module.id}`);

            return (
              <NavLink
                key={module.id}
                to={path}
                title={sidebarCollapsed ? module.title : undefined}
                className={cn(
                  "group flex relative items-center gap-3 rounded-md cursor-pointer text-sm transition-all duration-200 mb-1",
                  sidebarCollapsed
                    ? "lg:justify-center py-2 px-4 lg:px-0"
                    : "justify-start px-3 py-2",
                  isActive
                    ? "bg-emerald-50 text-emerald-900 font-semibold dark:bg-emerald-500/10 dark:text-emerald-400 ring-1 ring-emerald-100/50 dark:ring-emerald-500/20"
                    : "text-slate-800 font-medium hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100",
                )}
              >
                {/* Standalone Active Left Bar */}
                {isActive && !sidebarCollapsed && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-emerald-700 dark:bg-emerald-400 rounded-r-full" />
                )}

                <module.icon
                  className={cn(
                    "h-5 w-5 shrink-0 transition-colors duration-200",
                    isActive
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-slate-800 group-hover:text-slate-600 dark:group-hover:text-slate-300",
                  )}
                />
                <span
                  className={cn(
                    "truncate whitespace-nowrap",
                    sidebarCollapsed ? "lg:hidden" : "ml-1",
                  )}
                >
                  {module.title}
                </span>
              </NavLink>
            );
          }

          // 2. RENDER COLLAPSIBLE MODULES (e.g. Sales, Inventory)
          const isOpen = expanded === module.id;
          const hasActiveChild = module.id === moduleId;
          const showChildren = isOpen && !sidebarCollapsed;
          const firstPage = module.pages[0];
          const headerPath = firstPage
            ? `${basePath}/${module.id}/${firstPage.id}`
            : undefined;

          return (
            <div key={module.id} className="mb-1">
              <div
                className={cn(
                  "group flex w-full relative items-center gap-2 rounded-md cursor-pointer text-sm transition-all duration-200",
                  sidebarCollapsed
                    ? "lg:justify-center py-2 px-4 lg:px-0"
                    : "justify-between px-3 py-2",
                  // Parent stays highlighted if it has an active child
                  hasActiveChild
                    ? "text-emerald-900 font-semibold bg-emerald-50/50 dark:bg-emerald-500/5 dark:text-emerald-400"
                    : "text-slate-800 font-medium hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100",
                )}
              >
                {/* Parent Active Left Bar (shows only if collapsed to keep UI clean when open) */}
                {hasActiveChild && !isOpen && !sidebarCollapsed && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-emerald-700 dark:bg-emerald-400 rounded-r-full" />
                )}

                {/* Clicking the label/icon navigates straight to the module's first page
                                    (e.g. HRM -> HRM Dashboard) AND expands the submenu, instead of only toggling it. */}
                <NavLink
                  to={headerPath ?? "#"}
                  onClick={() => {
                    if (!isOpen) {
                      handleModuleClick(module);
                    }
                  }}
                  title={sidebarCollapsed ? module.title : undefined}
                  className="flex items-center gap-2 overflow-hidden flex-1 min-w-0 outline-none"
                >
                  <module.icon
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors duration-200",
                      hasActiveChild
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-slate-800 group-hover:text-slate-600 dark:group-hover:text-slate-300",
                    )}
                  />
                  <span
                    className={cn(
                      "truncate whitespace-nowrap",
                      sidebarCollapsed ? "lg:hidden" : "ml-1",
                    )}
                  >
                    {module.title}
                  </span>
                </NavLink>

                {/* Chevron only toggles expand/collapse, without navigating */}
                <button
                  type="button"
                  onClick={() => handleModuleClick(module)}
                  className={cn(
                    "ml-auto transition-transform duration-200 shrink-0",
                    sidebarCollapsed && "lg:hidden",
                    isOpen && "rotate-180",
                  )}
                  aria-label={
                    isOpen
                      ? `Collapse ${module.title}`
                      : `Expand ${module.title}`
                  }
                >
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0",
                      hasActiveChild
                        ? "text-emerald-700 dark:text-emerald-400 opacity-80"
                        : "opacity-40",
                    )}
                  />
                </button>
              </div>

              <div
                className={cn(
                  "grid overflow-hidden transition-all duration-200 ease-in-out",
                  showChildren
                    ? "grid-rows-[1fr] opacity-100 mt-1"
                    : "grid-rows-[0fr] opacity-0",
                )}
              >
                <div className="min-h-0">
                  {/* Nested Line Connector Container */}
                  <div className="flex flex-col gap-1 relative pt-1 pb-1 before:absolute before:left-[1.3rem] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
                    {module.pages.map((page) => {
                      const pagePath = `${basePath}/${module.id}/${page.id}`;
                      const isActive =
                        module.id === moduleId &&
                        (page.id === nestedPageId ||
                          (nestedPageId.startsWith(page.id + "/") &&
                            !module.pages.some(
                              (p) =>
                                p.id !== page.id &&
                                nestedPageId.startsWith(p.id),
                            )));

                      return (
                        <NavLink
                          key={page.id}
                          to={pagePath}
                          className={cn(
                            "group flex items-center gap-3 pl-10 pr-3 py-1.5 text-sm rounded-md transition-all duration-200 relative",
                            // Subpath active styling
                            isActive
                              ? "text-emerald-900 bg-emerald-50 font-semibold ring-1 ring-emerald-100/50 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20"
                              : "text-slate-600 font-medium hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60",
                          )}
                        >
                          {/* Subpath Active Indicator Pill over the connector line */}
                          {isActive && (
                            <div className="absolute left-[1.2rem] top-1/2 -translate-y-1/2 w-[3px] h-[14px] bg-emerald-700 dark:bg-emerald-400 rounded-full z-10" />
                          )}
                          <span className="truncate">{page.title}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* loading, there are always few in sidebar, if none, always loading */}
        {visibleModules.length === 0 && (
          <div className="flex flex-col gap-2 mt-2">
            {status === "ready"
              ? "No modules available"
              : Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-8 w-full rounded bg-slate-100 dark:bg-slate-700 animate-pulse"
                  />
                ))}
          </div>
        )}
      </nav>
    </aside>
  );
};

export default ProjectLayoutSidebar;
