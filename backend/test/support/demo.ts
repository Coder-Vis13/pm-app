import type { DemoWorkspaceSetup } from "../../src/services/demoSeedService";
import type { TestApi } from "./api";
import { json } from "./http";
import type { TestUser } from "./users";

// Persona IDs (spec §5.4).
export const PRIYA = "22222222-2222-2222-2222-222222222222";
export const MATEO = "33333333-3333-3333-3333-333333333333";
export const JORDAN = "44444444-4444-4444-4444-444444444444";
export const LINA = "55555555-5555-5555-5555-555555555555";
export const NOAH = "66666666-6666-6666-6666-666666666666";
export const PERSONAS = [PRIYA, MATEO, JORDAN, LINA, NOAH];

/** What Try the demo returns; `projectId` is null once every Project was deleted (DM-7). */
export type DemoSetup = DemoWorkspaceSetup;

/** Sets up `demoVisitor`'s Demo Workspace via `POST /api/demo/workspace`. */
export async function setUpDemo(api: TestApi, demoVisitor: TestUser): Promise<DemoSetup> {
  return json(await api.requestAs(demoVisitor, "/api/demo/workspace", { method: "POST" }), 200);
}
