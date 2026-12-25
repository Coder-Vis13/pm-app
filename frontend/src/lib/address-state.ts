import type { NotFound, Screen } from "./app-route.ts";

/** A fetched list, as far as finding one id in it goes. */
export interface Listing {
  ids: string[] | undefined;
  isFetching: boolean;
  error: unknown;
}

export interface AddressData {
  /** The Workspaces the user belongs to. */
  workspaces: Listing;
  /** The addressed Project fetched by itself, to learn its Workspace. */
  lookup: { workspaceId: string | null | undefined; error: unknown };
  /** The Projects of the Workspace being shown. */
  projects: Listing;
  /** The addressed Project's Sections. */
  sections: Listing;
}

export type AddressState =
  | { status: "ok" | "loading" | "not-found" }
  | { status: "error"; error: unknown };

/** The backend's answers for a Project that isn't there for this user. */
export function isMissingError(error: unknown): boolean {
  const status = (error as { status?: number } | null)?.status;
  return status === 400 || status === 403 || status === 404;
}

/** Whether `id` is in the list, waiting for any fetch before saying it isn't. */
function find(listing: Listing, id: string): AddressState {
  if (listing.ids?.includes(id)) return { status: "ok" };
  if (listing.isFetching) return { status: "loading" };
  if (listing.error) return { status: "error", error: listing.error };
  return { status: listing.ids ? "not-found" : "loading" };
}

/** Whether what an address names can be shown to this user. */
export function addressState(screen: Screen | NotFound, data: AddressData): AddressState {
  if (screen.type === "not-found") return { status: "not-found" };
  if (screen.type !== "project" && screen.type !== "section") return { status: "ok" };

  const { workspaces, lookup, projects, sections } = data;
  // The list outranks the lookup, which may be a cached answer for a deleted Project.
  if (!projects.ids?.includes(screen.projectId)) {
    if (lookup.error) {
      return isMissingError(lookup.error)
        ? { status: "not-found" }
        : { status: "error", error: lookup.error };
    }
    if (workspaces.error && !workspaces.ids) return { status: "error", error: workspaces.error };
    if (!lookup.workspaceId) return { status: "loading" };
    const workspace = find(workspaces, lookup.workspaceId);
    if (workspace.status !== "ok") return workspace;
    const project = find(projects, screen.projectId);
    if (project.status !== "ok") return project;
  }

  return screen.type === "section" ? find(sections, screen.sectionId) : { status: "ok" };
}
