import { useId, useState } from "react";
import type { EvidenceBar, InsightEvidence } from "@/lib/insight-evidence";
import { cn } from "@/lib/utils";

/** One figure of a pair: its name, its bar and the figure itself. */
function BarRow({
  name,
  bar,
  fill,
}: {
  name: string;
  bar: EvidenceBar;
  fill: string;
}) {
  return (
    <div className="contents">
      <dt className="text-neutral-500">{name}</dt>
      {/* The bar only draws the figure beside it, so screen readers skip it. */}
      <dd aria-hidden="true" className="h-1.5 rounded-full bg-neutral-100">
        <div
          className={cn("h-full rounded-full", fill)}
          style={{ width: `${bar.percent}%` }}
        />
      </dd>
      <dd className="text-right font-medium text-neutral-700">{bar.value}</dd>
    </div>
  );
}

/**
 * "See the evidence": a text button that opens the Insight's comparison bars and
 * how it was found, closed by default (IC-5). It sits above the card's
 * open-the-Task click area, so using it never opens the Task.
 */
export function EvidenceDisclosure({
  evidence,
  titleId,
}: {
  evidence: InsightEvidence;
  /** Names the card's Task or Member, to tell the buttons apart. */
  titleId: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    // `data-evidence-open` lets the card grid lay out around an open panel.
    <div className="relative z-10 mt-3" data-evidence-open={open || undefined}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-describedby={titleId}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        className="cursor-pointer rounded-sm text-xs font-medium text-neutral-600 underline-offset-4 outline-none hover:text-neutral-900 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        See the evidence <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>

      <div id={id} hidden={!open} className="mt-3 text-xs tabular-nums">
        <div className="space-y-3">
          {evidence.barPairs.map((pair) => (
            <div
              key={pair.key}
              role="group"
              aria-labelledby={`${id}-${pair.key}`}
            >
              <p id={`${id}-${pair.key}`} className="mb-1 font-medium text-neutral-900">
                {pair.label}
              </p>
              <dl className="grid grid-cols-[5rem_1fr_auto] items-center gap-x-2 gap-y-1">
                <BarRow name={evidence.subjectLabel} bar={pair.subject} fill="bg-brand-600" />
                <BarRow name={evidence.typicalLabel} bar={pair.typical} fill="bg-neutral-400" />
              </dl>
            </div>
          ))}
        </div>
        <p className="mt-3 leading-relaxed text-neutral-500">{evidence.sentence}</p>
      </div>
    </div>
  );
}
