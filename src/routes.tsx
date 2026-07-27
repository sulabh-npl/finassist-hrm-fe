import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "./App";
import DashLayout from "./layouts/DashLayout";
import { ProjectLayout } from "./layouts/ProjectLayout";
import AuthLayout from "./layouts/AuthLayout";
import LandingPage from "./pages/general/LandingPage.tsx";
import NotFoundPage from "./pages/general/NotFoundPage.tsx";
import { ProjectProvider } from "./providers/project-provider";
import { HrmAccessProvider } from "./providers/hrm-access-provider";

// Modular Route Imports
import { authRoutes } from "./pages/auth/routes";
import { dashRoutes } from "./pages/dash.routes";


import { hrmRoutes } from "./pages/projects/hrm/routes.tsx";



import { GlobalErrorBoundary } from "./error.tsx";
import { publicRoutes } from "./pages/public/routes.tsx";
import generalRoutes from "./pages/projects/general/routes.tsx";

export const routes = [
    {
        element: <App />,
        errorElement: <GlobalErrorBoundary />,
        children: [
            {
                index: true,
                element: <LandingPage />,
            },
            {
                path: "dash",
                children: [
                    {
                        element: <DashLayout />,
                        children: dashRoutes,
                    },
                    {
                        path: "projects",
                        children: [
                            {
                                path: ":projectId",
                                element: (
                                    <ProjectProvider>
                                        <HrmAccessProvider>
                                            <ProjectLayout />
                                        </HrmAccessProvider>
                                    </ProjectProvider>
                                ),
                                children: [
                                    { index: true, element: <Navigate to="base/home" replace /> },
                                    {
                                        path: "base/home",
                                        lazy: async () => ({
                                            Component: (await import("./pages/projects/home.tsx"))
                                                .default,
                                        }),
                                    },
                                    {
                                        path: "base/inbox",
                                        lazy: async () => ({
                                            Component: (
                                                await import("./pages/projects/general/notifications/page")
                                            ).default,
                                        }),
                                    },
                                    {
                                        path: "general",
                                        children: generalRoutes,
                                    },
                               
                                 
                                    { path: "hrm", children: hrmRoutes },
                                    
                                   
                                    {
                                        path: "more",
                                        lazy: async () => ({
                                            Component: (
                                                await import("./pages/projects/mobile-more")
                                            ).default,
                                        }),
                                    },
                                  
                                    {
                                        path: "*",
                                        lazy: async () => ({
                                            Component: (
                                                await import("./pages/projects/in-progress.tsx")
                                            ).default,
                                        }),
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
            // {
            //     path: "reports/quotation/:quotationId",
            //     lazy: async () => ({
            //         Component: (
            //             await import("./pages/public/quotation/detail")
            //         ).default,
            //     }),
            // },
            {
                path: "reports",
                children: publicRoutes,
            },
         
            {
                path: "auth",
                element: <AuthLayout />,
                children: authRoutes,
            },
            {
                path: "*",
                element: <NotFoundPage />,
            },
        ],
    },
];

export const router = createBrowserRouter(routes);
