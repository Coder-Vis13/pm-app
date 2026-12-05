import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// One shared empty array for `data ?? EMPTY_ARRAY` fallbacks, so the fallback
// keeps the same identity across renders and memo dependencies stay stable.
export const EMPTY_ARRAY: readonly never[] = Object.freeze([]);
