import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, MailWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VerifyEmailAPI } from "./api";

function VerifyEmailPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token") ?? "";
    const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
    const [message, setMessage] = useState<string>("Verifying your email address...");

    useEffect(() => {
        document.title = "Verify Email | Fin-Assist";
    }, []);

    useEffect(() => {
        const verify = async () => {
            if (!token) {
                setStatus("error");
                setMessage("The verification link is missing its token.");
                return;
            }

            try {
                await VerifyEmailAPI({ token });
                setStatus("success");
                setMessage("Your email address has been verified.");
            } catch (err: any) {
                setStatus("error");
                setMessage(err.response?.data?.message || "Email verification failed.");
            }
        };

        verify();
    }, [token]);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-2 text-center">
                <div
                    className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
                        status === "success"
                            ? "bg-emerald-100 text-emerald-700"
                            : status === "error"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-primary/10 text-primary"
                    }`}
                >
                    {status === "loading" ? (
                        <Loader2 className="h-6 w-6 animate-spin" />
                    ) : status === "success" ? (
                        <CheckCircle2 className="h-6 w-6" />
                    ) : (
                        <MailWarning className="h-6 w-6" />
                    )}
                </div>
                <h1 className="text-3xl font-bold tracking-tight">Verify email</h1>
                <p className="text-muted-foreground">{message}</p>
            </div>

            {status !== "loading" && (
                <Button asChild className="h-10 w-full">
                    <Link to="/auth/login">Continue to sign in</Link>
                </Button>
            )}
        </div>
    );
}

export default VerifyEmailPage;
