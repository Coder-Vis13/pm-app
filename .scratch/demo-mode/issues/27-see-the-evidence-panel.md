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

**Status:** ready-for-agent

- [ ] Every Insight card has a "See the evidence ▾" button that is closed by default and toggles the panel, with the arrow flipping
- [ ] The panel shows one bar pair (this vs Baseline) for each of the Insight's measures, labelled in glossary terms
- [ ] The sentence names the correct method, sample size, and (for Isolation Forest) score and cutoff. IQR wording is correct for IQR Insights.
- [ ] Accessible: keyboard toggle, `aria-expanded`, visible focus ring, bars labelled for screen readers
- [ ] Insights without method or Baseline data (stored before ticket 26) show a sensible fallback or no button
- [ ] Frontend lint and build pass, with unit tests for the sentence and bar formatting
- [ ] Checked in the browser on the demo overview, for one Insight of each kind
