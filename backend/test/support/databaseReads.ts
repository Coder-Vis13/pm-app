import { subscribe, unsubscribe } from "node:diagnostics_channel";

interface FetchEvent {
  request: { origin: string; path: string };
}

/**
 * Runs `action` and returns its result with the database requests made
 * meanwhile, as rounds of table names (sorted). A new round starts when a
 * request is sent while none is in flight, so everything in one round finished
 * before the next began. Watches Node's `fetch`, so nothing is stubbed.
 */
export async function recordReadRounds<T>(action: () => Promise<T>): Promise<{ result: T; rounds: string[][] }> {
  const rounds: string[][] = [];
  const inFlight = new Set<object>();

  const onStart = (message: unknown) => {
    const { request } = message as FetchEvent;
    const url = new URL(request.path, request.origin);
    if (url.origin !== new URL(process.env.SUPABASE_URL!).origin) return;
    const table = url.pathname.match(/^\/rest\/v1\/(\w+)$/)?.[1];
    if (!table) return;
    if (inFlight.size === 0) rounds.push([]);
    inFlight.add(request);
    rounds[rounds.length - 1].push(table);
  };
  const onEnd = (message: unknown) => {
    inFlight.delete((message as FetchEvent).request);
  };

  subscribe("undici:request:create", onStart);
  subscribe("undici:request:trailers", onEnd);
  subscribe("undici:request:error", onEnd);
  try {
    const result = await action();
    return { result, rounds: rounds.map((tables) => tables.sort()) };
  } finally {
    unsubscribe("undici:request:create", onStart);
    unsubscribe("undici:request:trailers", onEnd);
    unsubscribe("undici:request:error", onEnd);
  }
}
