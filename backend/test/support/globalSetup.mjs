// `--test-global-setup` for `npm test`: runs once in the test-runner process,
// before any test file starts. The runner doesn't apply `--import tsx`, so
// load localStack.ts through tsx's API; it exports the stack env, which every
// test-file child then inherits.
import { require as tsxRequire } from "tsx/cjs/api";

export function globalSetup() {
  tsxRequire("./localStack.ts", import.meta.url);
}
