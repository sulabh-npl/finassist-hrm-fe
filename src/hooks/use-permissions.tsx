import { useProject } from "@/providers/project-provider";
import type { ProjectPermission } from "@/types/project";
import { hasProjectPermission, isProjectAdmin } from "@/config/pages";

export const usePermissions = () => {
    const { access } = useProject();

    const isOwner = isProjectAdmin(access);

    const hasPermission = (permission: ProjectPermission | ProjectPermission[] | string | string[]): boolean => {
        if (isOwner) return true;
        if (Array.isArray(permission)) {
            return permission.every((perm) => hasProjectPermission(access, perm as ProjectPermission));
        }

        return hasProjectPermission(access, permission as ProjectPermission);
    };

    return {
        isOwner,
        hasPermission,
    };
};
