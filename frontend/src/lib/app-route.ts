/** The public landing page; where anyone without a session ends up. */
export const LANDING_PATH = "/";

/** Where the signed-in app lives; everything under it requires a session. */
export const APP_PATH = "/app";

/** Router state accepted when navigating to `APP_PATH`. */
export interface AppRouteState {
  /** Project to open first instead of Home. */
  projectId?: string | null;
}
