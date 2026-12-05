import { Badge } from "@/components/ui/badge";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/task-format";
import { healthTone, priorityTone, statusTone, type Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";
import type { HealthStatus, PriorityLevel, StatusType } from "@/types/database";

/** A small solid marker in a tone's colour. */
export function ToneDot({ tone, className }: { tone: Tone; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("size-1.5 shrink-0 rounded-full", tone.dot, className)}
    />
  );
}

interface ToneBadgeProps {
  tone: Tone;
  label: string;
  dot?: boolean;
  className?: string;
}

function ToneBadge({ tone, label, dot = false, className }: ToneBadgeProps) {
  return (
    <Badge variant="tinted" className={cn(tone.badge, className)}>
      {dot && <ToneDot tone={tone} className="mr-0.5" />}
      {label}
    </Badge>
  );
}

type BadgeOptions = Pick<ToneBadgeProps, "dot" | "className">;

export function StatusBadge({
  status,
  ...options
}: { status: StatusType } & BadgeOptions) {
  return (
    <ToneBadge
      tone={statusTone(status)}
      label={STATUS_LABELS[status]}
      {...options}
    />
  );
}

export function PriorityBadge({
  priority,
  ...options
}: { priority: PriorityLevel } & BadgeOptions) {
  return (
    <ToneBadge
      tone={priorityTone(priority)}
      label={PRIORITY_LABELS[priority]}
      {...options}
    />
  );
}

export function HealthBadge({
  health,
  label,
  ...options
}: { health: HealthStatus; label: string } & BadgeOptions) {
  return <ToneBadge tone={healthTone(health)} label={label} {...options} />;
}
