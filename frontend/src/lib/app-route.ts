/** The public landing page; where anyone without a session ends up. */
export const LANDING_PATH = "/";

/** Where the signed-in app lives; everything under it requires a session. */
export const APP_PATH = "/app";

/** Public sign-up page. */
export const SIGN_UP_PATH = "/signup";

/** Public sign-in page (auth ticket 02). */
export const SIGN_IN_PATH = "/login";

/** Router state accepted when navigating to `APP_PATH`. */
export interface AppRouteState {
  /** Project to open first instead of Home. */
  projectId?: string | null;
}
