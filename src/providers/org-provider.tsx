import { isProjectAdmin } from "@/config/pages";
import { useProject } from "@/providers/project-provider";

export function useOrg() {
  const { projectId, access } = useProject();

  return {
    orgId: projectId,
    isOwner: isProjectAdmin(access),
  };
}
