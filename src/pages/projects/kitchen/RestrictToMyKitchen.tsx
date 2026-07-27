import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useProject } from "@/providers/project-provider";
import { useKitchenSupervisorGuard } from "./useKitchenSupervisorGuard";

/**
 * Wraps pages that a kitchen supervisor (non admin/owner) shouldn't reach at
 * all - kitchen list/create, kitchen items, the unfiltered orders list,
 * reports list. Redirects straight to their own kitchen's detail page.
 * Uses an absolute path since these routes aren't uniformly nested at the
 * same depth (e.g. "orders" vs "orders/detail/:id"), so a relative "../"
 * wouldn't reliably land in the same place from every wrapped page.
 */
export function RestrictToMyKitchen({ children }: { children: ReactNode }) {
  const { projectId } = useProject();
  const { loading, isRestricted, myKitchenId } = useKitchenSupervisorGuard();

  if (loading) return <div>Loading...</div>;
  if (isRestricted && myKitchenId) {
    return (
      <Navigate to={`/dash/projects/${projectId}/kitchen/kitchens/detail/${myKitchenId}`} replace />
    );
  }
  return <>{children}</>;
}
