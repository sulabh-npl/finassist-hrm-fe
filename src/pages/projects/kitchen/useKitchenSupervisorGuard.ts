import { useEffect, useState } from "react";
import { useProject } from "@/providers/project-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { isProjectAdmin } from "@/config/pages";
import { getMyKitchenDashboard } from "./kitchens/api";

/**
 * A kitchen supervisor (not a project admin/owner) should only ever reach
 * their own kitchen's detail page - everything else in the Kitchen module
 * (kitchen list, kitchen items, the unfiltered orders list, reports list)
 * gets redirected there. Admins/owners are never restricted.
 */
export function useKitchenSupervisorGuard() {
  const { projectId, access } = useProject();
  const { me } = useHrmAccess();
  const [loading, setLoading] = useState(true);
  const [myKitchenId, setMyKitchenId] = useState<string | null>(null);

  const isAdminOrOwner = isProjectAdmin(access);

  useEffect(() => {
    if (isAdminOrOwner || !projectId || !me?.employeeId) {
      setLoading(false);
      return;
    }
    getMyKitchenDashboard(projectId, me.employeeId)
      .then((dash) => setMyKitchenId(dash?.supervising_kitchens?.[0]?.id ?? null))
      .catch(() => setMyKitchenId(null))
      .finally(() => setLoading(false));
  }, [isAdminOrOwner, projectId, me?.employeeId]);

  return {
    loading,
    isRestricted: !isAdminOrOwner && Boolean(myKitchenId),
    myKitchenId,
  };
}
