import { get } from "../lib/api-client";

/** Wakes a sleeping backend; the response is ignored (DM-3). */
const pingHealth = (): Promise<unknown> => get("/health");

export { pingHealth };
