import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

/** An auth form's submit button, with a spinner while the request is in flight. */
export function AuthSubmitButton({
  isSubmitting,
  label,
  busyLabel,
  disabled = false,
}: {
  isSubmitting: boolean;
  label: string;
  busyLabel: string;
  disabled?: boolean;
}) {
  return (
    <Button type="submit" size="lg" className="mt-1 h-10" disabled={isSubmitting || disabled}>
      {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
      {isSubmitting ? busyLabel : label}
    </Button>
  );
}
