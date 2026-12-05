/**
 * Identity colours (ticket 21): each Member and each Project gets a colour
 * picked by hashing its id, so it looks the same everywhere without storing
 * anything. Red, amber (and orange, too close to it) and the brand burgundy
 * are left out: they already mean Blocked, Waiting and the primary action.
 *
 * Class names are written out in full so Tailwind can find them.
 */
/** Pale tint with -800 text: every pair is well above AA (4.5:1). */
const AVATAR_COLOURS: readonly string[] = [
  "bg-sky-100 text-sky-800",
  "bg-teal-100 text-teal-800",
  "bg-emerald-100 text-emerald-800",
  "bg-lime-100 text-lime-800",
  "bg-cyan-100 text-cyan-800",
  "bg-violet-100 text-violet-800",
  "bg-indigo-100 text-indigo-800",
  "bg-slate-100 text-slate-800",
];

/** Solid tile for a white icon: each is at least 3:1 against white. */
const PROJECT_COLOURS: readonly string[] = [
  "bg-indigo-600 text-white",
  "bg-teal-600 text-white",
  "bg-sky-600 text-white",
  "bg-violet-600 text-white",
  "bg-emerald-600 text-white",
  "bg-lime-700 text-white",
  "bg-cyan-700 text-white",
  "bg-slate-600 text-white",
];

/** FNV-1a: small, fast and spreads similar ids (UUIDs) well. */
function hash(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function pick(palette: readonly string[], id: string): string {
  return palette[hash(id) % palette.length];
}

/** No user id (an unknown Member) gets the neutral grey, not a shared hue. */
const MISSING_MEMBER = "bg-muted text-muted-foreground";

/** Tailwind classes for a Member's avatar circle. */
export function avatarColour(userId: string | null | undefined): string {
  return userId ? pick(AVATAR_COLOURS, userId) : MISSING_MEMBER;
}

/** Tailwind classes for a Project's colour tile. */
export function projectColour(projectId: string): string {
  return pick(PROJECT_COLOURS, projectId);
}
