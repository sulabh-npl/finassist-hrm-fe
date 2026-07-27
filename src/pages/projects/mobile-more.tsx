import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import type { IconType } from "react-icons";
import { ChevronRight } from "lucide-react";
import { getERPModules, filterHrmPages } from "@/config/pages";
import { useProject } from "@/providers/project-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";

function getFirstPagePath(basePath: string, moduleId: string, pageId?: string) {
    if (!pageId) {
        return null;
    }

    return `${basePath}/${moduleId}/${pageId}`;
}

type MoreItem = {
    key: string;
    icon?: IconType;
    title: string;
    description?: string;
    path: string | null;
    badge: string;
};

export default function MobileMorePage() {
    const navigate = useNavigate();
    const { access, projectId, project } = useProject();
    const { can: hrmCan } = useHrmAccess();

    const basePath = `/dash/projects/${projectId}`;

    const items: MoreItem[] = useMemo(() => {
        if (!project || !access) {
            return [];
        }

        const modules = filterHrmPages(getERPModules(project, access), hrmCan)
            .filter((module) => !module.isStandalone)
            .filter((module) => module.id === "hrm");

        return modules.flatMap((module) => {
            // Flattened modules (e.g. HRM): show each page as its own card
            // instead of collapsing them behind a single module card.
            if (module.flatten) {
                return module.pages.map((page) => ({
                    key: `${module.id}-${page.id}`,
                    icon: page.icon,
                    title: page.title,
                    description: page.description,
                    path: getFirstPagePath(basePath, module.id, page.id),
                    badge: module.title,
                }));
            }

            const firstPage = module.pages[0];

            return [
                {
                    key: module.id,
                    icon: module.icon,
                    title: module.title,
                    description: firstPage?.description || "Open module pages",
                    path: getFirstPagePath(basePath, module.id, firstPage?.id),
                    badge: `${module.pages.length} pages`,
                },
            ];
        });
    }, [access, project, hrmCan, basePath]);

    const handleSelect = (path: string | null) => {
        if (!path) {
            return;
        }

        navigate(path);
    };

    return (
        <section className="space-y-5 pb-4">
            <header className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    More modules
                </p>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">More</h1>
                <p className="text-sm text-slate-500">
                    Open the remaining module hubs and jump straight into their first page.
                </p>
            </header>

            <div className="grid gap-3 sm:grid-cols-2">
                {items.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelect(item.path)}
                        disabled={!item.path}
                        className="group flex w-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 transition-colors group-hover:bg-blue-50 group-hover:text-blue-700">
                            {item.icon&& <item.icon className="h-5 w-5" />}
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h2 className="truncate text-base font-semibold text-slate-900">
                                        {item.title}
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500 line-clamp-2">
                                        {item.description || "Open this page"}
                                    </p>
                                </div>
                                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                                    {item.badge}
                                </span>
                            </div>
                        </div>
                    </button>
                ))}
            </div>
        </section>
    );
}