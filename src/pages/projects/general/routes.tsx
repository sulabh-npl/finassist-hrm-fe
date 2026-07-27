import type { RouteObject } from "react-router-dom";

const generalRoutes: RouteObject[] = [
    {
        path: "contacts",
        lazy: async () => ({
            Component: (await import("./contacts/page.tsx")).default,
        }),
    },
   
];

export default generalRoutes;
