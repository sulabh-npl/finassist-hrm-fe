import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
            <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
                    Error 404
                </p>
                <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                    Page Not Found
                </h1>
                <p className="mt-3 text-sm text-slate-600">
                    The page you requested does not exist or has been moved.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
                    <Button asChild>
                        <Link to="/">Go Home</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link to="/dash">Go To Dashboard</Link>
                    </Button>
                </div>
            </section>
        </main>
    );
}
