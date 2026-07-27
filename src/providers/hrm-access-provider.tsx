import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import { useProject } from "@/providers/project-provider";
import { meApi } from "@/utils/hrmApi";
import type { HrmMe, HrmPermission } from "@/types/hrm";

type HrmAccessStatus = "loading" | "ready" | "error";

interface HrmAccessContextType {
    me: HrmMe | null;
    status: HrmAccessStatus;
    refresh: () => Promise<void>;

    isAdmin: boolean;
    isHead: boolean;
    isManager: boolean;
    role: HrmMe["role"] | null;
    departmentId: string | null;
    headOfDepartmentIds: string[];

    /** Does the current user hold this permission (any of, if an array)? */
    can: (permission: HrmPermission | HrmPermission[]) => boolean;
    /** Can the user delegate this permission to others? */
    canGrant: (permission: HrmPermission) => boolean;
}

const HrmAccessContext = createContext<HrmAccessContextType | undefined>(undefined);

export function HrmAccessProvider({ children }: { children: ReactNode }) {
    const { projectId, project } = useProject();
    // The provider wraps the whole project subtree, but HRM identity only exists
    // for HRM-enabled projects — avoid firing a failing /me on every other module.
    const hrmEnabled = project?.isHRMEnabled ?? false;
    const [me, setMe] = useState<HrmMe | null>(null);
    const [status, setStatus] = useState<HrmAccessStatus>("loading");

    const refresh = useCallback(async () => {
        // Project still resolving — stay in loading so consumers don't act on a
        // premature "ready" with no identity.
        if (!projectId || !project) {
            setStatus("loading");
            return;
        }

        // Loaded, but HRM isn't enabled for this project: nothing to fetch.
        if (!hrmEnabled) {
            setMe(null);
            setStatus("ready");
            return;
        }

        try {
            setStatus("loading");
            const res = await meApi.get(projectId);
            setMe(res.data?.data ?? null);
            setStatus("ready");
        } catch {
            setMe(null);
            setStatus("error");
        }
    }, [projectId, project, hrmEnabled]);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    const value = useMemo<HrmAccessContextType>(() => {
        const permissionSet = new Set<string>(me?.permissions ?? []);
        const grantableSet = new Set<string>(me?.grantablePermissions ?? []);
        const isAdmin = me?.isAdmin ?? false;

        const can = (permission: HrmPermission | HrmPermission[]) => {
            if (isAdmin) return true;
            const list = Array.isArray(permission) ? permission : [permission];
            return list.some((p) => permissionSet.has(p));
        };

        return {
            me,
            status,
            refresh,
            isAdmin,
            isHead: me?.isHead ?? false,
            isManager: me?.isManager ?? false,
            role: me?.role ?? null,
            departmentId: me?.departmentId ?? null,
            headOfDepartmentIds: me?.headOfDepartmentIds ?? [],
            can,
            canGrant: (permission: HrmPermission) => grantableSet.has(permission),
        };
    }, [me, status, refresh]);

    return <HrmAccessContext.Provider value={value}>{children}</HrmAccessContext.Provider>;
}

export function useHrmAccess() {
    const context = useContext(HrmAccessContext);
    if (!context) {
        throw new Error("useHrmAccess must be used within HrmAccessProvider");
    }
    return context;
}
