import { createHash } from "crypto";
import { supabase } from "../lib/supabaseClient";
import { AppError } from "../lib/errors";

const GENESIS_HASH = "0".repeat(64);
const MAX_SEAL_ATTEMPTS = 5;
const UNIQUE_VIOLATION = "23505";

//SHA-256 hashing
function computeHash(prevHash: string, historyId: string, snapshot: unknown, createdAt: string) {
  const payload = `${prevHash}|${historyId}|${JSON.stringify(snapshot)}|${createdAt}`;
  return createHash("sha256").update(payload).digest("hex");
}

//Return the current hash of the latest audit log entry (the chain tip), or the genesis hash if the audit log is empty
async function getLastAuditHash(): Promise<string> {
  const { data, error } = await supabase
    .from("cryptographic_audit_log")
    .select("curr_hash")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500);
  return data?.curr_hash ?? GENESIS_HASH;
}

// Seals from this process run one at a time, so they never compete for the
// chain tip with each other; the retry below handles other processes.
let sealQueue: Promise<unknown> = Promise.resolve();

//Append a hash-chain entry for the latest task_history row (if not already sealed)
export function taskHistoryEntry(taskId: string): Promise<void> {
  const seal = sealQueue.then(() => sealLatestHistory(taskId));
  sealQueue = seal.catch(() => {});
  return seal;
}

async function sealLatestHistory(taskId: string) {
  const { data: history, error: histError } = await supabase
    .from("task_history")
    .select("id, task_snapshot, created_at")
    .eq("task_id", taskId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (histError) throw new AppError(histError.message, 500);
  if (!history) return;

  const { data: existing } = await supabase
    .from("cryptographic_audit_log")
    .select("id")
    .eq("task_history_id", history.id)
    .maybeSingle();

  if (existing) return;

  // A unique index on prev_hash rejects a link whose parent another process's
  // seal took first; read the new tip and try again. The database sets
  // created_at, so a link is always stamped after the parent it read.
  for (let attempt = 1; attempt <= MAX_SEAL_ATTEMPTS; attempt++) {
    const prevHash = await getLastAuditHash();
    const { error } = await supabase.from("cryptographic_audit_log").insert({
      task_history_id: history.id,
      prev_hash: prevHash,
      curr_hash: computeHash(prevHash, history.id, history.task_snapshot, history.created_at),
    });

    if (!error) return;
    if (error.code !== UNIQUE_VIOLATION) throw new AppError(error.message, 500);
  }

  throw new AppError("Couldn't seal the Task change: the audit chain is busy. Please try again.", 500);
}

// PostgREST returns at most 1,000 rows per request, so the chain is read in pages.
const AUDIT_PAGE_SIZE = 500;

//Verify each link in the audit chain to check if its broken and that the task history hasn't been altered
export async function verifyAuditChain(pageSize = AUDIT_PAGE_SIZE): Promise<{
  valid: boolean;
  checked: number;
  brokenAt?: string;
}> {
  //start from genesis hash, carried across pages
  let expectedPrev = GENESIS_HASH;
  let checked = 0;

  for (;;) {
    const { data: entries, error } = await supabase
      .from("cryptographic_audit_log")
      .select("id, task_history_id, prev_hash, curr_hash, created_at, task_history(task_snapshot, created_at)")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(checked, checked + pageSize - 1);

    if (error) throw new AppError(error.message, 500);
    if (!entries?.length) return { valid: true, checked };

    for (const entry of entries) {
      if (entry.prev_hash !== expectedPrev) {
        return { valid: false, checked, brokenAt: entry.id };
      }

      const history = entry.task_history as unknown as {
        task_snapshot: unknown;
        created_at: string;
      };

      const expectedCurr = computeHash(
        entry.prev_hash,
        entry.task_history_id!,
        history.task_snapshot,
        history.created_at
      );

      if (entry.curr_hash !== expectedCurr) {
        return { valid: false, checked, brokenAt: entry.id };
      }

      expectedPrev = entry.curr_hash;
      checked++;
    }

    if (entries.length < pageSize) return { valid: true, checked };
  }
}

export async function listAuditLog(limit = 50) {
  const { data, error } = await supabase
    .from("cryptographic_audit_log")
    .select("id, task_history_id, prev_hash, curr_hash, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new AppError(error.message, 500);
  return data ?? [];
}
