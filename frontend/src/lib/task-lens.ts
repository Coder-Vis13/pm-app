/**
 * Which view the hero's Task lens shows (ticket 16, revision 2, concept A):
 * the status card a status board shows, or Flowsight's view of the same Task.
 *
 * - Hovering peeks at Flowsight's view; leaving goes back.
 * - Scrolling the lens into view wipes to Flowsight's view for good.
 * - With neither, auto-play switches views a few times as a fallback.
 * - Picking a view with the toggle wins over all of them.
 * - Under reduced motion it starts on Flowsight's view and never auto-plays.
 */
export type LensView = "statusCard" | "flowsight";

export interface LensState {
  /** The view shown when the lens isn't hovered and no view was picked. */
  base: LensView;
  hovered: boolean;
  /** The view picked with the toggle, if any. */
  chosen: LensView | null;
  /** Whether the auto-play fallback still runs. */
  autoPlay: boolean;
  /** Auto-play switches so far. */
  switches: number;
}

export type LensEvent =
  | { type: "hoverStart" }
  | { type: "hoverEnd" }
  | { type: "scrolledIntoView" }
  | { type: "autoTick" }
  | { type: "choose"; view: LensView };

/** How many times auto-play switches views before it stops. */
export const AUTO_SWITCHES = 5;

export function initialLens(reducedMotion: boolean): LensState {
  return {
    base: reducedMotion ? "flowsight" : "statusCard",
    hovered: false,
    chosen: null,
    autoPlay: !reducedMotion,
    switches: 0,
  };
}

export function lensReducer(state: LensState, event: LensEvent): LensState {
  switch (event.type) {
    case "hoverStart":
      return { ...state, hovered: true, autoPlay: false };
    case "hoverEnd":
      return { ...state, hovered: false };
    case "scrolledIntoView":
      return state.chosen ? state : { ...state, base: "flowsight", autoPlay: false };
    case "autoTick": {
      if (!state.autoPlay) return state;
      const switches = state.switches + 1;
      return {
        ...state,
        base: state.base === "statusCard" ? "flowsight" : "statusCard",
        switches,
        autoPlay: switches < AUTO_SWITCHES,
      };
    }
    case "choose":
      return { ...state, chosen: event.view, autoPlay: false };
  }
}

export function shownView(state: LensState): LensView {
  return state.chosen ?? (state.hovered ? "flowsight" : state.base);
}
