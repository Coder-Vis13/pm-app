# 27: "See the evidence" panel: comparison bars and how it was found

**What to build:** Each Insight card gets a small labelled text button, **"See the evidence ▾"**. It opens a panel inline on the card, closed by default. The panel shows:

- **Comparison bars:** for each of the Insight's measures, this Task (or Member) against the Project's Baseline.
- **One sentence on how it was found,** naming the method specifically, with the score against the cutoff and how many items it was compared with. For example: *"Found by an Isolation Forest model trained on this Project's 18 Tasks. Its score of 0.71 is above the 0.65 cutoff for flagging."* or *"Found by an outlier test (IQR) comparing the Project's 5 Members."*

This keeps the math one click away. Everyday users can ignore it, and technical readers can see a real model at work.

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-5** (the Status timeline is ticket 28).

## Rules

- Use a text button, not an icon. It carries `aria-expanded`, works with the keyboard, and hides nothing behind hovering.
- Never use "anomaly" or "bottleneck" in user-facing text. Name the methods only inside the panel: "Isolation Forest", "outlier test (IQR)".
- Use the method, sample size and Baselines that ticket 26 stores. The score and cutoff are already stored.

**Blocked by:** 26 (Each Insight card compares with the Project's typical value)

**Status:** resolved

- [x] Every Insight card has a "See the evidence ▾" button that is closed by default and toggles the panel, with the arrow flipping
- [x] The panel shows one bar pair (this vs Baseline) for each of the Insight's measures, labelled in glossary terms
- [x] The sentence names the correct method, sample size, and (for Isolation Forest) score and cutoff. IQR wording is correct for IQR Insights.
- [x] Accessible: keyboard toggle, `aria-expanded`, visible focus ring, bars labelled for screen readers
- [x] Insights without method or Baseline data (stored before ticket 26) show a sensible fallback or no button
- [x] Frontend lint and build pass, with unit tests for the sentence and bar formatting
- [x] Checked in the browser on the demo overview, for one Insight of each kind

## Comments

2026-12-08: Built on `feature/see-the-evidence`, on top of `feature/insight-baseline-comparison`, and code-reviewed with the findings fixed (a53fcdc). Frontend tests (84), lint and build pass. Backend unchanged.

Browser check on the demo overview against the local Supabase stack: all 9 cards had the button, closed by default; Waiting, Handoff and Focus panels read correctly; Enter and Space toggled it with a visible focus ring; the card body still opened its Task. Not checked in the browser: narrow widths, and Insights stored before ticket 26 (no button; tests only).

Differs from the example wording: the sentence says "35 of this Project's Tasks", because the sample counts only the rows detection compared.

2026-12-08, follow-up (owner feedback: the score and cutoff mean nothing to a recruiter): the sentence "Its score of … is above the … cutoff for flagging." is removed. The panel now names only the method and how many were compared. This supersedes the score and cutoff wording above.

Also from the follow-up browser check: at an 800px-wide window the bars had shrunk to dots, so on a narrow card each bar now sits on its own line under its figure.

2026-12-08, second follow-up (owner decision): the "how it was found" sentence is removed altogether, so the panel names no method ("Isolation Forest", "outlier test (IQR)") or sample size. It shows the comparison bars only. This supersedes the sentence and method rules above.
