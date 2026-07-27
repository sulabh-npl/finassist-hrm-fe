import { useParams } from "react-router-dom";

export function DemoPage() {
    const { moduleId, pageId } = useParams();

    if (moduleId && pageId) {
        return (
            <section className="space-y-5">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Module Page
                    </p>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        {moduleId} / {pageId}
                    </h1>
                    <p className="mt-2 text-sm text-slate-600 sm:text-base">
                        This page shell is ready. You can now build specific UI for this module
                        screen.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Accounting Workspace
                </p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Finance Quick Access
                </h1>
                <p className="mt-2 text-sm text-slate-600 sm:text-base">
                    Use these pages for day-to-day accounting operations. All routes are flat and
                    easy to navigate.
                </p>
            </div>
        </section>
    );
}
