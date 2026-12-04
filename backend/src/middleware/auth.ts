import { Request, Response, NextFunction } from "express";
import {
  AuthError,
  AuthUnknownError,
  isAuthApiError,
  isAuthRetryableFetchError,
} from "@supabase/supabase-js";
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
 * expired token is a 401. Failing to verify a token for any other reason
 * (e.g. the JWKS can't be fetched) goes to the error handler as a 5xx.
 */
export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("Authorization");
  if (!header?.startsWith(BEARER_PREFIX)) {
    return next(new AppError("Missing access token", 401));
  }

  let claims;
  try {
    claims = await verifyAccessToken(header.slice(BEARER_PREFIX.length).trim());
  } catch (err) {
    return next(err);
  }
  if (!claims) {
    return next(new AppError("Invalid or expired access token", 401));
  }

  const authReq = req as AuthRequest;
  authReq.userId = claims.sub;
  authReq.isAnonymous = claims.is_anonymous === true;
  next();
}

/**
 * The token's claims, or null when the token itself is bad (malformed, forged,
 * expired). Anything else, such as the auth server or its signing keys being
 * unreachable, is thrown, so a caller with a good token isn't signed out.
 */
async function verifyAccessToken(token: string) {
  if (!token) return null;
  let result: Awaited<ReturnType<typeof supabase.auth.getClaims>>;
  try {
    result = await supabase.auth.getClaims(token);
  } catch (err) {
    if (isRejectedTokenError(err)) return null;
    throw err;
  }
  const { data, error } = result;
  if (error) {
    if (isAuthServiceFailure(error)) throw error;
    return null;
  }
  return data?.claims.sub ? data.claims : null;
}

// getClaims throws plain Errors (not AuthErrors) when the token's own claims fail validation.
const REJECTED_CLAIM_MESSAGES = new Set(["JWT has expired", "Missing exp claim", "Invalid alg claim"]);

function isRejectedTokenError(err: unknown): boolean {
  // WebCrypto refusing the token's algorithm or signature is also the token's fault.
  if (err instanceof DOMException) return true;
  return err instanceof Error && REJECTED_CLAIM_MESSAGES.has(err.message);
}

/** Network failures, auth-server 5xx responses and unreadable replies. */
function isAuthServiceFailure(error: AuthError): boolean {
  return (
    isAuthRetryableFetchError(error) ||
    error instanceof AuthUnknownError ||
    (isAuthApiError(error) && error.status >= 500)
  );
}
