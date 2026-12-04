/**
 * Points the app at the local Supabase stack using the values
 * `supabase status -o env` prints, and refuses to run against anything that
 * isn't local, so a stray `.env` with live credentials can never be used by
 * the suite.
 *
 * `npm test` loads this module twice over: as `--test-global-setup` in the
 * test-runner process, and via `--import` in every test-file child. The CLI
 * runs only in the runner, because concurrent `supabase status` calls fail:
 * it exports the values plus the `PM_TEST_STACK` marker, and the children
 * inherit them and skip the CLI. The local-hostname guard runs in every
 * process either way.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";

const STACK_MARKER = "PM_TEST_STACK";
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

function exportLocalStackEnv(): void {
  const stack = readLocalStackEnv();
  process.env.SUPABASE_URL = stack.API_URL;
  process.env.SUPABASE_SERVICE_ROLE_KEY = stack.SERVICE_ROLE_KEY;
  process.env.SUPABASE_ANON_KEY = stack.ANON_KEY;
  process.env.SUPABASE_DB_URL = stack.DB_URL;
  process.env[STACK_MARKER] = "1";
}

function assertLocal(url: string | undefined): void {
  const hostname = url ? new URL(url).hostname : undefined;
  if (hostname !== "127.0.0.1" && hostname !== "localhost") {
    throw new Error(`Refusing to run tests against non-local Supabase: ${url}`);
  }
}

if (process.env[STACK_MARKER] !== "1") exportLocalStackEnv();
assertLocal(process.env.SUPABASE_URL);
assertLocal(process.env.SUPABASE_DB_URL);
