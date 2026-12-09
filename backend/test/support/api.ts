import type { AddressInfo } from "node:net";
import { createApp, type AppOptions } from "../../src/app";
import type { TestUser } from "./users";

export interface TestApi {
  /** Sends a request to the running app; `path` starts with `/`. */
  request(path: string, init?: RequestInit): Promise<Response>;
  /** Sends a request with `user`'s access token as `Authorization: Bearer`. */
  requestAs(user: TestUser, path: string, init?: RequestInit): Promise<Response>;
  close(): Promise<void>;
}

/** Starts `createApp()` on an ephemeral port. Close it in `t.after`. */
export async function startApi(options?: AppOptions): Promise<TestApi> {
  const server = createApp(options).listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  const request = (path: string, init?: RequestInit) => fetch(`${baseUrl}${path}`, init);

  return {
    request,
    requestAs: (user, path, init) => {
      const headers = new Headers(init?.headers);
      headers.set("Authorization", `Bearer ${user.accessToken}`);
      return request(path, { ...init, headers });
    },
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      ),
  };
}
