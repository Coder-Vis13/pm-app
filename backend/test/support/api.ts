import type { AddressInfo } from "node:net";
import { createApp } from "../../src/app";

export interface TestApi {
  /** Sends a request to the running app; `path` starts with `/`. */
  request(path: string, init?: RequestInit): Promise<Response>;
  close(): Promise<void>;
}

/** Starts `createApp()` on an ephemeral port. Close it in `t.after`. */
export async function startApi(): Promise<TestApi> {
  const server = createApp().listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    request: (path, init) => fetch(`${baseUrl}${path}`, init),
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      ),
  };
}
