import type {
  HealthStatus,
  PriorityLevel,
  StatusType,
} from "@/types/database";

/**
 * The one colour language for Status, Priority and Project Health.
 * `badge` is a soft tint (pale background, darker text); `dot` is a small
 * solid marker. In Progress is blue rather than the burgundy brand, which
 * would read as Blocked.
 */
export interface Tone {
  badge: string;
  dot: string;
  /** For plain text or an icon in the tone, outside a badge. */
  text: string;
}

function tone(bg: string, text: string, dot: string): Tone {
  return { badge: `${bg} ${text}`, dot, text };
}

const GREY = tone("bg-neutral-100", "text-neutral-600", "bg-neutral-400");
const BLUE = tone("bg-blue-50", "text-blue-700", "bg-blue-500");
const AMBER = tone("bg-amber-50", "text-amber-700", "bg-amber-500");
const RED = tone("bg-red-50", "text-red-700", "bg-red-600");
const GREEN = tone("bg-emerald-50", "text-emerald-700", "bg-emerald-500");

const STATUS_TONES: Record<StatusType, Tone> = {
  to_do: GREY,
  in_progress: BLUE,
  waiting: AMBER,
  blocked: RED,
  done: GREEN,
};

const PRIORITY_TONES: Record<PriorityLevel, Tone> = {
  low: GREY,
  medium: GREY,
  high: AMBER,
  critical: RED,
};

const HEALTH_TONES: Record<HealthStatus, Tone> = {
  healthy: GREEN,
  at_risk: AMBER,
  critical: RED,
};

export function statusTone(status: StatusType): Tone {
  return STATUS_TONES[status];
}

export function priorityTone(priority: PriorityLevel): Tone {
  return PRIORITY_TONES[priority];
}

export function healthTone(health: HealthStatus): Tone {
  return HEALTH_TONES[health];
}
