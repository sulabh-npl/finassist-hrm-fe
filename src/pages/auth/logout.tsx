import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { LogOut, Loader2, AlertCircle } from "lucide-react";
import { apiClient } from "../../utils/api";

export default function LogoutPage() {
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Set page title
    useEffect(() => {
        document.title = "Sign Out | SkillmatcherAI";
    }, []);

    // Add keyboard shortcut for quick logout (Ctrl/Cmd + Enter)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !isLoggingOut) {
                handleLogout();
            } else if (e.key === "Escape" && !isLoggingOut) {
                handleCancel();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isLoggingOut]);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        setError(null);

        try {
            await apiClient.post("/auth/logout");
            // Add a small delay for better UX
            await new Promise((resolve) => setTimeout(resolve, 300));
            window.location.href = "/auth/login";
        } catch (error: any) {
            console.error("Logout failed:", error);
            setError(error.response?.data?.message || "Logout failed. Redirecting anyway...");
            // Even if logout fails, redirect to sign-in after showing error briefly
            setTimeout(() => {
                window.location.href = "/auth/login";
            }, 1500);
        } finally {
            setIsLoggingOut(false);
        }
    };

    const handleCancel = () => {
        // router.back();
        window.history.back();
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
                    <LogOut className="h-8 w-8 text-destructive" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Sign out</h1>
                    <p className="mt-2 text-muted-foreground">
                        Are you sure you want to sign out of your account?
                    </p>
                </div>
            </div>

            {error && (
                <div className="rounded-md bg-destructive/10 p-4 text-sm text-destructive border border-destructive/20">
                    <div className="flex items-start gap-2">
                        <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                </div>
            )}

            <div className="space-y-4">
                <Button
                    variant="destructive"
                    className="w-full h-11"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                >
                    {isLoggingOut ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Signing out...
                        </>
                    ) : (
                        "Sign out"
                    )}
                </Button>

                <Button
                    variant="outline"
                    className="w-full h-11"
                    onClick={handleCancel}
                    disabled={isLoggingOut}
                >
                    Cancel
                </Button>
            </div>

            <div className="text-center text-xs text-muted-foreground">
                <p>
                    Press <kbd className="px-1 rounded bg-muted font-mono">Esc</kbd> to cancel or{" "}
                    <kbd className="px-1 rounded bg-muted font-mono">⌘ Enter</kbd> to sign out
                </p>
            </div>
        </div>
    );
}
