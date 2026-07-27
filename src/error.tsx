import { useRouteError, isRouteErrorResponse, Link } from "react-router-dom";

export function GlobalErrorBoundary() {
    const error = useRouteError();

    // Log the error to your tracking service (Sentry, Datadog, etc.) or console in dev
    console.error("Global Error Caught:", error);

    let title = "Something went wrong";
    let message = "An unexpected error occurred. We've been notified and are looking into it.";

    // Handle routing errors (e.g., 404 Not Found)
    if (isRouteErrorResponse(error)) {
        if (error.status === 404) {
            title = "Page Not Found";
            message = "We couldn't find the page you were looking for.";
        } else {
            title = `${error.status} - ${error.statusText}`;
            message = error.data?.message || message;
        }
    }
    // Handle standard JavaScript/React errors (like Error #310)
    else if (error instanceof Error) {
        message = error.message;
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#fbfcfd] px-4 text-center dark:bg-slate-950">
            <div className="max-w-md space-y-6">
                <div className="flex justify-center">
                    {/* You can replace this with a custom SVG or warning icon */}
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                        <svg
                            className="h-10 w-10"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                            />
                        </svg>
                    </div>
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                    {title}
                </h1>

                <p className="text-base text-slate-600 dark:text-slate-400">{message}</p>

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                    <button
                        onClick={() => window.location.reload()}
                        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 dark:bg-slate-50 dark:text-slate-900 dark:hover:bg-slate-200"
                    >
                        Reload Page
                    </button>
                    <Link
                        to="/"
                        className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                        Go to Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
}
