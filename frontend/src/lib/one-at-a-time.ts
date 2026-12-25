/**
 * Returns a function that runs an async action, and ignores further calls until
 * that action settles. Unlike a disabled button, it holds from the first call
 * rather than from the next render.
 */
export function oneAtATime() {
  let running = false;

  return async (action: () => Promise<void>): Promise<void> => {
    if (running) return;

    running = true;
    try {
      await action();
    } finally {
      running = false;
    }
  };
}
