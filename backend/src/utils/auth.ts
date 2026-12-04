// Reads the caller's identity, set by `requireUser`, from the request.

import { Request } from "express";
import { AuthRequest } from "../middleware/auth";

export function getUserId(req: Request): string {
  return (req as AuthRequest).userId;
}

/**
 * Whether the caller is an anonymous user (a demo visitor). The only way code
 * learns this: routes pass it to services as a plain parameter, never the request.
 */
export function isAnonymous(req: Request): boolean {
  return (req as AuthRequest).isAnonymous;
}
