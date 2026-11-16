import type { Project, Viewer } from "@/features/project";

export function canManage(
  project: Pick<Project, "managerUserId">,
  viewer?: Viewer,
) {
  return (
    viewer?.role === "admin" ||
    (viewer?.role === "manager" && project.managerUserId === viewer.id)
  );
}
