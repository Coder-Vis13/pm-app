import { Request, Response, NextFunction } from "express";
import { supabase } from "../lib/supabaseClient";
import { AppError } from "../lib/errors";

export interface AuthRequest extends Request {
  userId: string;
  isAnonymous: boolean;
}

const BEARER_PREFIX = "Bearer ";

/**
 * Verifies the caller's Supabase access token (`Authorization: Bearer <jwt>`)
 * and records who they are on the request. With asymmetric signing keys the
 * check is local against the cached JWKS; any missing, malformed, forged or
 * expired token is a 401.
 */
export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("Authorization");
  if (!header?.startsWith(BEARER_PREFIX)) {
    return next(new AppError("Missing access token", 401));
  }

  const claims = await verifyAccessToken(header.slice(BEARER_PREFIX.length).trim());
  if (!claims) {
    return next(new AppError("Invalid or expired access token", 401));
  }

  const authReq = req as AuthRequest;
  authReq.userId = claims.sub;
  authReq.isAnonymous = claims.is_anonymous === true;
  next();
}

async function verifyAccessToken(token: string) {
  if (!token) return null;
  try {
    // getClaims returns auth errors but throws plain Errors (e.g. on an expired token).
    const { data, error } = await supabase.auth.getClaims(token);
    if (error || !data?.claims.sub) return null;
    return data.claims;
  } catch {
    return null;
  }
}
