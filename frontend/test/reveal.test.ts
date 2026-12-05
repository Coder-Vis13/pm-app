import { test } from "node:test";
import assert from "node:assert/strict";
import { observeReveals, revealDelay, type RevealTarget } from "../src/lib/reveal.ts";

// Ticket 16: landing-page blocks reveal as they scroll into view. Reduced
// motion, or a browser without IntersectionObserver, shows everything at once.

function target(): RevealTarget {
  return { dataset: {} } as RevealTarget;
}

const isRevealed = (el: RevealTarget) => el.dataset.revealed === "true";

/** A stand-in for the browser's IntersectionObserver we can fire by hand. */
class FakeObserver {
  static last: FakeObserver | undefined;
  observed = new Set<unknown>();
  disconnected = false;
  private readonly callback: IntersectionObserverCallback;
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    FakeObserver.last = this;
  }
  observe(el: unknown) {
    this.observed.add(el);
  }
  unobserve(el: unknown) {
    this.observed.delete(el);
  }
  disconnect() {
    this.disconnected = true;
    this.observed.clear();
  }
  fire(entries: { target: unknown; isIntersecting: boolean }[]) {
    this.callback(
      entries as unknown as IntersectionObserverEntry[],
      this as unknown as IntersectionObserver,
    );
  }
}
const Observer = FakeObserver as unknown as typeof IntersectionObserver;

test("with reduced motion, every block is revealed at once", () => {
  const blocks = [target(), target()];
  observeReveals(blocks, { reducedMotion: true, IntersectionObserver: Observer });
  assert.ok(blocks.every(isRevealed));
});

test("without IntersectionObserver, every block is revealed at once", () => {
  const blocks = [target(), target()];
  observeReveals(blocks, { reducedMotion: false });
  assert.ok(blocks.every(isRevealed));
});

test("blocks stay hidden until they scroll into view", () => {
  const [a, b] = [target(), target()];
  observeReveals([a, b], { reducedMotion: false, IntersectionObserver: Observer });
  assert.ok(!isRevealed(a) && !isRevealed(b));

  FakeObserver.last!.fire([
    { target: a, isIntersecting: true },
    { target: b, isIntersecting: false },
  ]);
  assert.ok(isRevealed(a));
  assert.ok(!isRevealed(b));
});

test("a revealed block stays revealed and is no longer watched", () => {
  const a = target();
  observeReveals([a], { reducedMotion: false, IntersectionObserver: Observer });
  const observer = FakeObserver.last!;
  observer.fire([{ target: a, isIntersecting: true }]);
  observer.fire([{ target: a, isIntersecting: false }]);
  assert.ok(isRevealed(a));
  assert.ok(!observer.observed.has(a));
});

test("cleanup stops watching", () => {
  const stop = observeReveals([target()], {
    reducedMotion: false,
    IntersectionObserver: Observer,
  });
  stop();
  assert.ok(FakeObserver.last!.disconnected);
});

test("revealDelay staggers a block through --reveal-delay, in ms", () => {
  assert.deepEqual(revealDelay(90), { "--reveal-delay": "90ms" });
});
