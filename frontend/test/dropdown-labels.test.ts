import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createElement, type ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createServer, type ViteDevServer } from "vite";

// App Polish ticket 02: a closed dropdown shows the same wording as its
// options, never the stored value.

const root = path.resolve(import.meta.dirname, "..");
const DIALOG_STUB = "\0inline-dialog";

let vite: ViteDevServer;

before(async () => {
  process.env.VITE_SUPABASE_URL = "http://localhost";
  process.env.VITE_SUPABASE_ANON_KEY = "test";
  process.env.VITE_API_URL = "http://localhost";
  vite = await createServer({
    root,
    configFile: false,
    envDir: false,
    logLevel: "error",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    resolve: { alias: { "@": path.join(root, "src") } },
    plugins: [
      {
        // Dialogs render through a portal, which server rendering skips, so
        // render their content in place.
        name: "inline-dialog",
        enforce: "pre",
        resolveId: (id) => (id.endsWith("/components/ui/dialog") ? DIALOG_STUB : null),
        load: (id) =>
          id === DIALOG_STUB
            ? ["Dialog", "DialogContent", "DialogHeader", "DialogTitle", "DialogDescription"]
                .map((name) => `export const ${name} = ({ children }) => children;`)
                .join("\n")
            : null,
      },
    ],
  });
});

after(() => vite.close());

/** The text each closed dropdown shows, in page order. */
async function closedDropdowns(file: string, name: string, props: object) {
  const module = await vite.ssrLoadModule(file);
  const html = renderToString(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(module[name] as ComponentType, props)
    )
  );
  return [...html.matchAll(/data-slot="select-value"[^>]*>([^<]*)</g)].map((match) => match[1]);
}

const noop = () => {};

function dependenciesForm(props: object) {
  return closedDropdowns(
    "/src/components/task-detail-dialog/task-detail-dialog-sections.tsx",
    "TaskDetailDialogSections",
    {
      task: { id: "t1" },
      subtasks: [],
      dependencies: [],
      dependenciesOpen: true,
      dateConflictMessages: [],
      dependencyType: "blocked_by",
      dependencyTaskId: "",
      dependencyOptions: [{ id: "t2", title: "Write the brief" }],
      loadAvailableTasks: noop,
      activity: [],
      ...props,
    }
  );
}

test("the Dependencies form shows Blocked by, and asks for a Task", async () => {
  assert.deepEqual(await dependenciesForm({}), ["Blocked by", "Select a task"]);
});

test("the Dependencies form shows Blocks and the chosen Task's title", async () => {
  assert.deepEqual(
    await dependenciesForm({ dependencyType: "blocking", dependencyTaskId: "t2" }),
    ["Blocks", "Write the brief"]
  );
});

test("New task opens with To do, Medium and Unassigned", async () => {
  assert.deepEqual(
    await closedDropdowns("/src/components/task/CreateTaskDialog.tsx", "CreateTaskDialog", {
      open: true,
      onClose: noop,
      projectId: "p1",
      sectionId: "s1",
    }),
    ["To do", "Medium", "Unassigned"]
  );
});

test("a Role dropdown shows the Role's label", async () => {
  assert.deepEqual(
    await closedDropdowns("/src/components/RoleSelect.tsx", "RoleSelect", {
      value: "editor",
      onChange: noop,
      ariaLabel: "Role",
    }),
    ["Editor"]
  );
});
