import { useRef, useState } from "react";

/** Tracks an auth form's request, so submits can be ignored while it's in flight. */
export function useSubmitGuard() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  // State updates are async, so a ref guards against a double submit.
  const inFlight = useRef(false);

  const setInFlight = (value: boolean) => {
    inFlight.current = value;
    setIsSubmitting(value);
  };

  return {
    /** For rendering. */
    isSubmitting,
    /** For the submit handler: up to date even before the next render. */
    isInFlight: () => inFlight.current,
    start: () => setInFlight(true),
    finish: () => setInFlight(false),
  };
}
