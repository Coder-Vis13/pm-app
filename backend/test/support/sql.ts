import { spawnSync } from "node:child_process";

export interface SqlResult {
  /** The query's rows, one per line, columns separated by `|`. */
  output: string;
  /** Messages the database raised at `WARNING` level, without the prefix. */
  warnings: string[];
}

const WARNING_PREFIX = "WARNING:";

/**
 * Runs `sql` with `psql` as the local database's superuser, the way pg_cron
 * runs scheduled jobs. Test-only: for what neither the API nor the service-role
 * client can reach, such as `auth.users` and `RAISE WARNING` messages.
 */
export function runSql(sql: string): SqlResult {
  const result = spawnSync(
    "psql",
    [process.env.SUPABASE_DB_URL!, "--no-psqlrc", "--tuples-only", "--no-align", "-v", "ON_ERROR_STOP=1", "-c", sql],
    { encoding: "utf8" }
  );
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`psql failed: ${result.stderr}`);

  return {
    output: result.stdout.trim(),
    warnings: result.stderr
      .split("\n")
      .filter((line) => line.startsWith(WARNING_PREFIX))
      .map((line) => line.slice(WARNING_PREFIX.length).trim()),
  };
}
