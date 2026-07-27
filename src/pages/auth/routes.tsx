import { type RouteObject, Navigate } from "react-router-dom";

export const authRoutes: RouteObject[] = [
    { path: "login", lazy: async () => ({ Component: (await import("./login")).default }) },
    { path: "register", lazy: async () => ({ Component: (await import("./register")).default }) },
    {
        path: "forgot-password",
        lazy: async () => ({ Component: (await import("./forgot-password")).default }),
    },
    {
        path: "reset-password",
        lazy: async () => ({ Component: (await import("./reset-password")).default }),
    },
    {
        path: "verify-email",
        lazy: async () => ({ Component: (await import("./verify-email")).default }),
    },
    {
        path: "unverified",
        lazy: async () => ({ Component: (await import("./unverified")).default }),
    },
    { path: "sign-in", element: <Navigate to="/auth/login" replace /> },
    { path: "sign-up", element: <Navigate to="/auth/register" replace /> },
    { path: "logout", lazy: async () => ({ Component: (await import("./logout")).default }) },
];
