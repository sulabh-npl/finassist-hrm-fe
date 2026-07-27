import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "../../providers/auth-provider";
import { GoogleLoginAPI, LoginAPI, loginSchema, type LoginFormData } from "./api";
import { GoogleOAuthProvider } from "../../providers/google-oauth-provider";
import { Link } from "react-router-dom";

function getPostLoginRedirect() {
    const redirect = new URLSearchParams(window.location.search).get("redirect");

    if (!redirect || !redirect.startsWith("/")) {
        return null;
    }

    return redirect;
}

function getSuccessRedirectPath(defaultProjectId?: string | null) {
    return (
        getPostLoginRedirect() ??
        (defaultProjectId ? `/dash/projects/${defaultProjectId}` : "/dash")
    );
}

function SignInPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);

    const { user } = useAuth();

    useEffect(() => {
        document.title = "Sign In | Fin-Assist";
    }, []);

    useEffect(() => {
        if (user) {
            window.location.href = getSuccessRedirectPath(user.defaultProjectId);
        }
    }, [user]);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginFormData) => {
        setIsLoading(true);
        setError(null);

        try {
            const user = await LoginAPI(data);
            // window.location.href = "/dash";
            window.location.href = getSuccessRedirectPath(user.defaultProjectId);
        } catch (err: unknown) {
            type AxiosishError = {
                response?: { status?: number; data?: { message?: string } };
            };
            const axiosErr =
                typeof err === "object" && err !== null ? (err as AxiosishError) : null;

            if (axiosErr?.response?.status === 403) {
                window.location.href = `/auth/unverified?email=${encodeURIComponent(data.email)}`;
                return;
            }

            setError(
                axiosErr?.response?.data?.message || "Login failed. Please check your credentials.",
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleLogin = async (credentialResponse: CredentialResponse) => {
        setIsLoading(true);
        setError(null);

        try {
            if (!credentialResponse.credential) {
                throw new Error("No credential received from Google");
            }

            const user = await GoogleLoginAPI(credentialResponse.credential);
            window.location.href = getSuccessRedirectPath(user.defaultProjectId);
        } catch (err: unknown) {
            type AxiosishError = { response?: { data?: { message?: string } } };
            const message =
                typeof err === "object" && err !== null
                    ? (err as AxiosishError).response?.data?.message
                    : undefined;
            setError(message || "Google login failed. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <GoogleOAuthProvider>
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="space-y-2 text-center">
                    <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
                    <p className="text-muted-foreground">Sign in to your Fin-Assist account</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {error && (
                        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20 flex items-center gap-2">
                            <svg
                                className="h-4 w-4 shrink-0"
                                fill="currentColor"
                                viewBox="0 0 20 20"
                            >
                                <path
                                    fillRule="evenodd"
                                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                    clipRule="evenodd"
                                />
                            </svg>
                            {error}
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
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

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="password">Password</Label>
                            <Link
                                to="/auth/forgot-password"
                                className="text-xs text-primary hover:underline"
                            >
                                Forgot password?
                            </Link>
                        </div>
                        <div className="relative">
                            <Input
                                {...register("password")}
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                disabled={isLoading}
                                className="h-10 pr-10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="text-xs text-destructive">{errors.password.message}</p>
                        )}
                    </div>

                    <Button disabled={isLoading} className="h-10 w-full" type="submit">
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isLoading ? "Signing in..." : "Sign In"}
                    </Button>
                </form>

                <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-muted"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="bg-background px-2 text-muted-foreground">
                            Or continue with
                        </span>
                    </div>
                </div>

                <Suspense
                    fallback={
                        <Button disabled className="w-full h-10">
                            Loading Google...
                        </Button>
                    }
                >
                    <div className="flex justify-center">
                        <GoogleLogin onSuccess={handleGoogleLogin} />
                    </div>
                </Suspense>

                <p className="text-center text-sm text-muted-foreground">
                    Don't have an account?{" "}
                    <Link
                        to="/auth/register"
                        className="underline underline-offset-4 hover:text-primary font-medium"
                    >
                        Sign up
                    </Link>
                </p>
            </div>
        </GoogleOAuthProvider>
    );
}

export default SignInPage;
