import type { NotFound, Screen } from "../../lib/app-route";
import type { Project, Section } from "../../types/database";

/** What the address names; a bad one selects nothing. */
export type NavTarget = Screen | NotFound;

export interface ProjectWithSections extends Project {
  sections: Section[];
}

export type OpenMenu =
  | { kind: "project"; projectId: string }
  | { kind: "section"; projectId: string; sectionId: string };

export type SidebarDialog =
  | { kind: "rename-project"; projectId: string; currentName: string }
  | { kind: "rename-section"; projectId: string; sectionId: string; currentName: string }
  | { kind: "add-project" }
  | { kind: "add-section"; projectId: string }
  | { kind: "delete-project"; projectId: string; projectName: string }
  | { kind: "delete-section"; projectId: string; sectionId: string; sectionName: string };

export interface SidebarUiState {
  isOpen: boolean;
  expandedProjectIds: Set<string>;
  openMenu: OpenMenu | null;
  dialog: SidebarDialog | null;
}
