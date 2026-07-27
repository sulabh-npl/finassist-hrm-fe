import { Navigate, type RouteObject } from "react-router-dom";
import type { ComponentType } from "react";

const component = (load: () => Promise<{ default: ComponentType }>) => async () => ({
    Component: (await load()).default,
});

export const hrmRoutes: RouteObject[] = [
    { index: true, element: <Navigate to="dashboard" replace /> },
    { path: "dashboard", lazy: component(() => import("./dashboard")) },
    { path: "departments", lazy: component(() => import("./departments")) },
    { path: "employees", lazy: component(() => import("./employees")) },
    { path: "employees/:id", lazy: component(() => import("./employees/detail")) },
    { path: "employees/:empId/edit", lazy: component(() => import("./employees/create")) },
    { path: "attendance", lazy: component(() => import("./attendance")) },
    { path: "leaves", lazy: component(() => import("./leaves")) },
    { path: "shifts", lazy: component(() => import("./shifts")) },
    { path: "roster", lazy: component(() => import("./roster")) },
    { path: "holidays", lazy: component(() => import("./holidays")) },
    { path: "overtime-pay", lazy: component(() => import("./overtime-pay")) },
    { path: "overtime", lazy: component(() => import("./overtime")) },
    { path: "payroll", lazy: component(() => import("./payroll")) },
    { path: "categories", lazy: component(() => import("./categories")) },
    { path: "manual-points", lazy: component(() => import("./manual-points")) },
    { path: "projects", lazy: component(() => import("./projects")) },
    { path: "projects/:hrmProjectId", lazy: component(() => import("./projects/detail")) },
    { path: "projects/:hrmProjectId/edit", lazy: component(() => import("./projects/edit")) },
    { path: "tasks", lazy: component(() => import("./tasks")) },
    { path: "tasks/create", lazy: component(() => import("./tasks/create")) },
    { path: "tasks/employee-create", lazy: component(() => import("./tasks/employee-create")) },
    { path: "tasks/:taskId", lazy: component(() => import("./tasks/create")) },
    { path: "story-points", lazy: component(() => import("./story-points/dashboard")) },
    {
        path: "story-points/my-incentives",
        lazy: component(() => import("./story-points/incentives")),
    },
    { path: "incentives", lazy: component(() => import("./incentives")) },
    { path: "suggestions", lazy: component(() => import("./suggestions")) },
    { path: "suggestions/create", lazy: component(() => import("./suggestions/create")) },
    { path: "suggestions/:id", lazy: component(() => import("./suggestions/detail")) },
];
