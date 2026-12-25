import path from "node:path";
import { createServer, type Plugin, type ViteDevServer } from "vite";

const root = path.resolve(import.meta.dirname, "..");

/**
 * A Vite server for tests to load app modules through (`ssrLoadModule`), for
 * modules Node can't import directly: those that use JSX or the `@/` alias.
 * Close it when the tests are done.
 */
export function createViteTestServer(plugins: Plugin[] = []): Promise<ViteDevServer> {
  return createServer({
    root,
    configFile: false,
    envDir: false,
    logLevel: "error",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    resolve: { alias: { "@": path.join(root, "src") } },
    plugins,
  });
}
