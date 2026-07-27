"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiClient } from "../utils/api";
import type { User } from "../types/main";

interface AuthContextType {
    status: "loading" | "authenticated" | "unauthenticated";
    loading: boolean;
    user: User | null;
    access: Array<{ organizationId: string; accessLevel?: string }>;
    refreshUser: () => Promise<void>;
}

const PRIVATE_ROUTES = ["/dash", "/projects", "/profile"];

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [status, setStatus] = useState<"loading" | "authenticated" | "unauthenticated">(
        "loading",
    );
    const [user, setUser] = useState<User | null>(null);
    const [access, setAccess] = useState<Array<{ organizationId: string; accessLevel?: string }>>([]);

    const checkAuth = async () => {
        try {
            setStatus("loading");
            const response = await apiClient.get("/auth/profile");
            if (response.data.data) {
                const profileData = response.data.data;
                setUser(profileData);

                // Populate org-level access list from the profile response.
                // The API may return access as profileData.access (array of
                // { organizationId, accessLevel }) or as a flat array on the
                // top-level response — handle both shapes gracefully.
                const rawAccess =
                    profileData.access ??
                    response.data.access ??
                    [];
                setAccess(
                    Array.isArray(rawAccess)
                        ? rawAccess.map((a: { organizationId?: string; projectId?: string; accessLevel?: string }) => ({
                              organizationId: a.organizationId ?? a.projectId ?? "",
                              accessLevel: a.accessLevel,
                          }))
                        : [],
                );

                setStatus("authenticated");
            } else {
                setUser(null);
                setAccess([]);
                setStatus("unauthenticated");
                // if current path starts with any authenticated route, redirect to sign-in
                const isPrivateRoute = PRIVATE_ROUTES.some((route) =>
                    window.location.pathname.startsWith(route),
                );
                if (isPrivateRoute) {
                    window.location.href =
                        "/auth/login?redirect=" + encodeURIComponent(window.location.pathname);
                }
            }
        } catch (error) {
            console.error("Auth check failed:", error);
            setUser(null);
            setAccess([]);
            setStatus("unauthenticated");
            const isPrivateRoute = PRIVATE_ROUTES.some((route) =>
                window.location.pathname.startsWith(route),
            );
            if (isPrivateRoute) {
                window.location.href =
                    "/auth/login?redirect=" + encodeURIComponent(window.location.pathname);
            }
        }
    };

    const refreshUser = async () => {
        await checkAuth();
    };

    useEffect(() => {
        checkAuth();
    }, []);

    return (
        <AuthContext.Provider
            value={{ status, loading: status === "loading", user, access, refreshUser }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
