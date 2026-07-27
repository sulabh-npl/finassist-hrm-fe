import { useProject } from "@/providers/project-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { getERPModules, filterHrmPages } from "@/config/pages";
import type { ErpPage } from "@/config/pages";

const Hamburger = () => {
    const { projectId, project, access } = useProject();
    const { can: hrmCan } = useHrmAccess();
    const [isOpen, setIsOpen] = useState(false);
    const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());

    const location = useLocation();
    const currentPath = location.pathname;

    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isOpen]);

    const basePath = `/dash/projects/${projectId}`;

    const { ungrouped, sections } = useMemo(() => {
        if (!project || !access) {
            return { ungrouped: [] as ErpPage[], sections: [] as { name: string; pages: ErpPage[] }[] };
        }

        const modules = filterHrmPages(getERPModules(project, access), hrmCan).filter(
            (m) => m.id === "hrm",
        );

        const hrmModule = modules[0];
        if (!hrmModule) {
            return { ungrouped: [], sections: [] };
        }

        const ungroupedPages = hrmModule.pages.filter((p) => !p.section);
        const sectionOrder: string[] = [];
        const grouped: Record<string, ErpPage[]> = {};

        hrmModule.pages.forEach((p) => {
            if (!p.section) return;
            if (!grouped[p.section]) {
                grouped[p.section] = [];
                sectionOrder.push(p.section);
            }
            grouped[p.section].push(p);
        });

        return {
            ungrouped: ungroupedPages,
            sections: sectionOrder.map((name) => ({ name, pages: grouped[name] })),
        };
    }, [project, access, hrmCan]);

    // Auto-expand the section containing the active page; collapse the rest by default.
    useEffect(() => {
        const activeSection = sections.find((s) =>
            s.pages.some((p) => currentPath === `${basePath}/hrm/${p.id}` || currentPath.startsWith(`${basePath}/hrm/${p.id}/`)),
        );

        setCollapsedSections(
            new Set(sections.filter((s) => s.name !== activeSection?.name).map((s) => s.name)),
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sections.length]);

    const toggleSection = (name: string) => {
        setCollapsedSections((prev) => {
            const next = new Set(prev);
            if (next.has(name)) next.delete(name);
            else next.add(name);
            return next;
        });
    };

    if (!projectId) {
        return null;
    }

    const renderLink = (page: ErpPage) => {
        const path = `${basePath}/hrm/${page.id}`;
        const isActive = currentPath === path || currentPath.startsWith(path + "/");
        return (
            <Link
                key={page.id}
                to={path}
                onClick={() => setIsOpen(false)}
                className={`block px-4 py-2.5 text-sm transition-colors ${
                    isActive
                        ? "bg-emerald-50 text-emerald-900 font-semibold border-l-2 border-emerald-900"
                        : "text-gray-700 hover:bg-gray-100"
                }`}
            >
                {page.title}
            </Link>
        );
    };

    return (
        <div className="fixed bottom-4 right-4 z-50" ref={menuRef}>
            {isOpen && (
                <div className="absolute bottom-full right-0 mb-3 w-64 max-h-[70vh] overflow-y-auto bg-white shadow-xl rounded-lg border border-gray-100">
                    {ungrouped.map(renderLink)}

                    {sections.map((section) => {
                        const isCollapsed = collapsedSections.has(section.name);
                        return (
                            <div key={section.name}>
                                <button
                                    type="button"
                                    onClick={() => toggleSection(section.name)}
                                    className="w-full flex items-center justify-between px-4 pt-3 pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-slate-700 hover:text-slate-600"
                                >
                                    <span>{section.name}</span>
                                    <ChevronDown
                                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                            !isCollapsed ? "rotate-180" : ""
                                        }`}
                                    />
                                </button>

                                {!isCollapsed && section.pages.map(renderLink)}
                            </div>
                        );
                    })}
                </div>
            )}

            <button
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-label="Toggle navigation menu"
                className="p-3 rounded-full bg-gray-800 text-white shadow-lg hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-800 transition-all active:scale-95"
            >
                <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d={isOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
                    />
                </svg>
            </button>
        </div>
    );
};

export default Hamburger;