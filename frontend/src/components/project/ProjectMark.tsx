import { FolderKanban } from "lucide-react";

import { projectColour } from "@/lib/identity-colours";
import { cn } from "@/lib/utils";

const SIZES = {
  /** Sidebar row: sits where the 16px folder icon was. */
  sm: { tile: "size-5 rounded-[5px]", icon: "size-3" },
  /** Home card and project overview title: 32px. */
  md: { tile: "size-8 rounded-lg", icon: "size-4" },
} as const;

/**
 * A Project's colour mark (ticket 21): a small rounded tile in the
 * Project's identity colour, with a white icon. Decorative; the Project's
 * name is always beside it.
 */
export function ProjectMark({
  projectId,
  size = "sm",
  className,
}: {
  projectId: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const { tile, icon } = SIZES[size];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center",
        tile,
        projectColour(projectId).className,
        className
      )}
    >
      <FolderKanban className={icon} strokeWidth={2} />
    </span>
  );
}
