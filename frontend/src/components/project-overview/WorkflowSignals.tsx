import type { ReactNode } from "react";
import { InsightIconTile } from "@/components/insights/InsightIconTile";
import type {
  InsightType,
  WorkflowSignalsViewModel,
} from "@/data/project-overview/formatters";
import { INSIGHT_GROUP_LABELS } from "@/lib/insight-chips";
import { cn } from "@/lib/utils";

interface WorkflowSignalsProps {
  signals: WorkflowSignalsViewModel;
}

/** One total per Insight type, in the chips' order and with their labels. */
function signalTotals(
  signals: WorkflowSignalsViewModel
): { type: InsightType; value: ReactNode; caption: string }[] {
  return [
    { type: "waiting", value: signals.waitingHours, caption: "total idle working time" },
    { type: "handoff", value: signals.handoffCount, caption: "total handoffs" },
    {
      type: "focus",
      value: (
        <>
          {signals.focusMemberCount}{" "}
          <span className="text-base font-normal text-neutral-500">
            {signals.focusMemberCount === 1 ? "person" : "people"}
          </span>
        </>
      ),
      caption: "with a Focus Insight",
    },
  ];
}

export function WorkflowSignals({ signals }: WorkflowSignalsProps) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-6 sm:p-8">
      <div className="grid gap-6 sm:grid-cols-3 sm:gap-8">
        {signalTotals(signals).map(({ type, value, caption }) => (
          <div
            key={type}
            className={cn(
              "space-y-1",
              type === "handoff" && "sm:border-x sm:border-neutral-100 sm:px-8"
            )}
          >
            <p className="flex items-center gap-2 text-sm text-neutral-500">
              <InsightIconTile type={type} />
              {INSIGHT_GROUP_LABELS[type]}
            </p>
            <p className="text-2xl font-semibold tabular-nums text-neutral-900">
              {value}
            </p>
            <p className="text-xs text-neutral-500">{caption}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
