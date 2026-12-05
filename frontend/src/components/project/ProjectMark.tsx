import { FolderKanban } from "lucide-react";

import { projectColour } from "@/lib/identity-colours";
import { cn } from "@/lib/utils";

/**
 * A Project's colour mark (ticket 21): a 32px rounded tile in the
 * Project's identity colour, with a white icon, on the Home card and
 * beside the project overview title. Decorative; the Project's name is
 * always beside it. The sidebar shows names only.
 */
export function ProjectMark({ projectId }: { projectId: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-lg",
        projectColour(projectId)
      )}
    >
      <FolderKanban className="size-4" strokeWidth={2} />
    </span>
  );
}
