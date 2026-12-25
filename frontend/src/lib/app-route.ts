/** The public landing page; where anyone without a session ends up. */
export const LANDING_PATH = "/";

/** Where the signed-in app lives; everything under it requires a session. */
export const APP_PATH = "/app";

/** Public sign-up page. */
export const SIGN_UP_PATH = "/signup";

/** Public sign-in page. */
export const SIGN_IN_PATH = "/login";

/** A screen of the signed-in app; each has its own address. */
export type Screen =
  | { type: "home" }
  | { type: "my-tasks" }
  | { type: "workspace-members" }
  | { type: "project"; projectId: string }
  | { type: "section"; projectId: string; sectionId: string };

/** An address under `APP_PATH` that names no screen. */
export type NotFound = { type: "not-found" };

export function screenPath(screen: Screen): string {
  switch (screen.type) {
    case "home":
      return APP_PATH;
    case "my-tasks":
      return `${APP_PATH}/my-tasks`;
    case "workspace-members":
      return `${APP_PATH}/members`;
    case "project":
      return `${APP_PATH}/projects/${screen.projectId}`;
    case "section":
      return `${APP_PATH}/projects/${screen.projectId}/sections/${screen.sectionId}`;
  }
}

// Ids are UUIDs; anything else would only make the backend fail.
const ID = "([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})";
const PROJECT_ADDRESS = new RegExp(`^${APP_PATH}/projects/${ID}(?:/sections/${ID})?$`, "i");

export function screenAt(pathname: string): Screen | NotFound {
  const path = pathname.replace(/\/+$/, "");
  const fixed: Screen[] = [{ type: "home" }, { type: "my-tasks" }, { type: "workspace-members" }];
  const match = fixed.find((screen) => screenPath(screen) === path);
  if (match) return match;

  const [, projectId, sectionId] = PROJECT_ADDRESS.exec(path) ?? [];
  if (!projectId) return { type: "not-found" };
  return sectionId
    ? { type: "section", projectId, sectionId }
    : { type: "project", projectId };
}
