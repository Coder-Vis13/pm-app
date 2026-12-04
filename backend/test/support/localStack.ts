/**
 * Preloaded before every test file (see `npm test`). Points the app at the
 * local Supabase stack using the values `supabase status -o env` prints, and
 * refuses to run against anything that isn't local, so a stray `.env` with
 * live credentials can never be used by the suite.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";

const repoRoot = path.resolve(__dirname, "../../..");

function readLocalStackEnv(): Record<string, string> {
  let output: string;
  try {
    output = execFileSync("supabase", ["status", "-o", "env"], {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    throw new Error(
      "Local Supabase stack is not running. Start it from the repo root with `supabase start`."
    );
  }

  const env: Record<string, string> = {};
  for (const line of output.split("\n")) {
    const match = line.match(/^([A-Z_]+)="(.*)"$/);
    if (match) env[match[1]] = match[2];
  }
  return env;
}

const stack = readLocalStackEnv();
const { hostname } = new URL(stack.API_URL);
if (hostname !== "127.0.0.1" && hostname !== "localhost") {
  throw new Error(`Refusing to run tests against non-local Supabase: ${stack.API_URL}`);
}

process.env.SUPABASE_URL = stack.API_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = stack.SERVICE_ROLE_KEY;
process.env.SUPABASE_ANON_KEY = stack.ANON_KEY;
