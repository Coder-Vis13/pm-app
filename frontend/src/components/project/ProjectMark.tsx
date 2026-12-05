import { FolderKanban } from "lucide-react";

import { projectColour } from "@/lib/identity-colours";
import { cn } from "@/lib/utils";

const SIZES = {
  /** Sidebar row: 16px, the same footprint as the old folder icon. */
  sm: { tile: "size-4 rounded-[4px]", icon: "size-2.5" },
  /** Home card and project overview title: 32px. */
  md: { tile: "size-8 rounded-lg", icon: "size-4" },
} as const;

/**
 * A Project's colour mark (ticket 21): a small rounded tile in the
 * Project's identity colour, with a white icon. Decorative; the Project's
 * name is always beside it. `selected` adds a brand ring (the sidebar's
 * cue for the open Project) without changing the tile's footprint.
 */
export function ProjectMark({
  projectId,
  size = "sm",
  selected = false,
}: {
  projectId: string;
  size?: keyof typeof SIZES;
  selected?: boolean;
}) {
  const { tile, icon } = SIZES[size];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center",
        tile,
        projectColour(projectId),
        selected && "ring-2 ring-brand-600 ring-offset-1 ring-offset-white"
      )}
    >
      <FolderKanban className={icon} strokeWidth={2} />
    </span>
  );
}
