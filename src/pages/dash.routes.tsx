import { type RouteObject, Navigate } from "react-router-dom";

export const dashRoutes: RouteObject[] = [
    {
        index: true,
        lazy: async () => ({ Component: (await import("./projects/all.tsx")).default }),
    },
    {
        path: "profile",
        lazy: async () => ({ Component: (await import("./profile/profile.tsx")).default }),
    },
    {
        path: "invites",
        lazy: async () => ({ Component: (await import("./profile/invites.tsx")).default }),
    },
    {
        path: "projects/new",
        lazy: async () => ({ Component: (await import("./projects/create")).default }),
    },
    { path: "projects", element: <Navigate to="/dash" replace /> },
];
