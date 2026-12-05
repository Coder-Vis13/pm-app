import { Badge } from "@/components/ui/badge";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/task-format";
import { healthTone, priorityTone, statusTone, type Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";
import type { HealthStatus, PriorityLevel, StatusType } from "@/types/database";

interface ToneBadgeProps {
  tone: Tone;
  label: string;
  dot?: boolean;
  className?: string;
}

function ToneBadge({ tone, label, dot = false, className }: ToneBadgeProps) {
  return (
    <Badge variant="tinted" className={cn(tone.badge, className)}>
      {dot && (
        <span
          aria-hidden
          className={cn("mr-0.5 size-1.5 shrink-0 rounded-full", tone.dot)}
        />
      )}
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
