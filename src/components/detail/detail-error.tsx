import { AlertCircle } from "lucide-react";

/** Inline error banner shared by the detail pages. Renders nothing when message is falsy. */
export function DetailError({ message }: { message?: string | null }) {
    if (!message) return null;
    return (
        <div className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-500" />
            <p>{message}</p>
        </div>
    );
}
