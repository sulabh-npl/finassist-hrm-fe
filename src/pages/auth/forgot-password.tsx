import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ForgotPasswordAPI, forgotPasswordSchema, type ForgotPasswordFormData } from "./api";
import { Link } from "react-router-dom";

function ForgotPasswordPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ForgotPasswordFormData>({
        resolver: zodResolver(forgotPasswordSchema),
    });

    const onSubmit = async (data: ForgotPasswordFormData) => {
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);

        try {
            await ForgotPasswordAPI(data);
            setSuccessMessage("If the email exists, we sent a password reset link.");
        } catch (err: unknown) {
            type AxiosishError = { response?: { data?: { message?: string } } };
            const message =
                typeof err === "object" && err !== null
                    ? (err as AxiosishError).response?.data?.message
                    : undefined;
            setError(message || "Unable to send reset link. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-2 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Mail className="h-6 w-6" />
                </div>
                <h1 className="text-3xl font-bold tracking-tight">Forgot password</h1>
                <p className="text-muted-foreground">We’ll send a reset link to your inbox.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {error && (
                    <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                {successMessage && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                        {successMessage}
                    </div>
                )}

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
                    {isLoading ? "Sending link..." : "Send reset link"}
                </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
                Remembered your password?{" "}
                <Link to="/auth/login" className="font-medium text-primary hover:underline">
                    Back to sign in
                </Link>
            </p>
        </div>
    );
}

export default ForgotPasswordPage;
