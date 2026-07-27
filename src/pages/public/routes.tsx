import { type RouteObject } from "react-router-dom";

export const publicRoutes: RouteObject[] = [
    {
        path: "contact/:entityId",
        lazy: async () => ({ Component: (await import("./contact/page.tsx")).default }),
    },
    {
        path: "quotation/:quotationId",
        lazy: async () => ({ Component: (await import("./quotation/detail.tsx")).default }),
    },
    {
        path: "quotations/:quotationId",
        lazy: async () => ({ Component: (await import("./quotation/detail.tsx")).default }),
    },
];
