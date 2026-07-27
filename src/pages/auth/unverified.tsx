import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, Loader2, MailWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    ResendVerificationEmailAPI,
    resendVerificationEmailSchema,
    type ResendVerificationEmailFormData,
} from "./api";

function UnverifiedPage() {
    const [searchParams] = useSearchParams();
    const initialEmail = searchParams.get("email") ?? "";
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ResendVerificationEmailFormData>({
        resolver: zodResolver(resendVerificationEmailSchema),
        defaultValues: { email: initialEmail },
    });

    const onSubmit = async (data: ResendVerificationEmailFormData) => {
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);

        try {
            await ResendVerificationEmailAPI(data);
            setSuccessMessage("Verification email sent. Check your inbox and spam folder.");
        } catch (err: any) {
            setError(err.response?.data?.message || "Unable to resend the verification email.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-2 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <MailWarning className="h-6 w-6" />
                </div>
                <h1 className="text-3xl font-bold tracking-tight">Email not verified</h1>
                <p className="text-muted-foreground">
                    Your account needs verification before you can sign in.
                </p>
            </div>

            {error && (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                    <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                </div>
            )}

            {successMessage && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                    {successMessage}
                </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        {...register("email")}
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        disabled={isLoading}
                        className="h-10"
                    />
                    {errors.email && (
                        <p className="text-xs text-destructive">{errors.email.message}</p>
                    )}
                </div>

                <Button className="h-10 w-full" type="submit" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isLoading ? "Resending..." : "Resend verification email"}
                </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
                Already verified?{" "}
                <Link to="/auth/login" className="font-medium text-primary hover:underline">
                    Sign in
                </Link>
            </p>
        </div>
    );
}

export default UnverifiedPage;
