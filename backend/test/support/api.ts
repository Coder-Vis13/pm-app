import type { AddressInfo } from "node:net";
import { createApp } from "../../src/app";
import type { TestUser } from "./users";

export interface TestApi {
  /** Sends a request to the running app; `path` starts with `/`. */
  request(path: string, init?: RequestInit): Promise<Response>;
  /** Sends a request authenticated as `user`. */
  requestAs(user: TestUser, path: string, init?: RequestInit): Promise<Response>;
  close(): Promise<void>;
}

/** Starts `createApp()` on an ephemeral port. Close it in `t.after`. */
export async function startApi(): Promise<TestApi> {
  const server = createApp().listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  const request = (path: string, init?: RequestInit) => fetch(`${baseUrl}${path}`, init);

  return {
    request,
    requestAs: (user, path, init) => {
      const headers = new Headers(init?.headers);
      // Temporary: the API identifies callers by X-User-Id until Identity
      // Foundation (ticket 02) switches it to `Authorization: Bearer`.
      headers.set("X-User-Id", user.id);
      return request(path, { ...init, headers });
    },
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      ),
  };
}
