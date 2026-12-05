import { test } from "node:test";
import assert from "node:assert/strict";
import { TECH_STACK } from "../src/lib/tech-stack.ts";

// Ticket 16: the landing page's "Built with" strip shows these tools as icons,
// in this order, each with a name for its accessible label and tooltip.

test("lists the ten tools from the ticket, in order", () => {
  assert.deepEqual(
    TECH_STACK.map((tool) => tool.name),
    [
      "React",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "shadcn/ui",
      "TanStack Query",
      "Node.js",
      "Express",
      "Supabase",
      "PostgreSQL",
    ],
  );
});

test("each tool has a unique id, usable as a React key", () => {
  const ids = TECH_STACK.map((tool) => tool.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("each tool has a brand colour for its icon", () => {
  for (const tool of TECH_STACK) {
    assert.match(tool.color, /^#[0-9A-F]{6}$/i, `${tool.name} colour`);
  }
});

test("each tool ships its own inline SVG path, so no icon is fetched at runtime", () => {
  for (const tool of TECH_STACK) {
    assert.match(tool.path, /^M/, `${tool.name} path starts with a moveto`);
    assert.ok(!/https?:/.test(tool.path), `${tool.name} path is not a URL`);
  }
});

// Revision 2: the React Query atom read as a second React logo at small sizes.
test("TanStack Query is shown with TanStack's own logo, not a second atom", () => {
  const tanstack = TECH_STACK.find((tool) => tool.name === "TanStack Query");
  assert.equal(tanstack?.id, "tanstack");
});

test("each tool's mark is its own", () => {
  const paths = TECH_STACK.map((tool) => tool.path);
  assert.equal(new Set(paths).size, paths.length);
});

test("each tool has a viewBox for its mark", () => {
  for (const tool of TECH_STACK) {
    assert.match(tool.viewBox, /^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/, `${tool.name} viewBox`);
  }
});
