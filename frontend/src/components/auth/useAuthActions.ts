import { useSubmitGuard } from "@/components/auth/useSubmitGuard";
import { useStartDemo } from "@/components/demo/useStartDemo";

/**
 * The two things an auth page can have under way: its own form's request and
 * starting the demo. Each is ignored while the other is in flight.
 */
export function useAuthActions() {
  const form = useSubmitGuard();
  const demo = useStartDemo();

  return {
    /** For rendering the form's own request. */
    isSubmitting: form.isSubmitting,
    /** For the submit handler: either action, up to date before the next render. */
    isBusy: () => form.isInFlight() || demo.isInFlight(),
    startSubmit: form.start,
    finishSubmit: form.finish,
    demo: {
      status: demo.status,
      isStarting: demo.isStarting,
      start: async () => {
        if (!form.isInFlight()) await demo.start();
      },
    },
  };
}
