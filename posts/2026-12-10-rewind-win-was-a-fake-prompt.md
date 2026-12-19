---
title: "my rewind win was actually a fake prompt"
slug: "rewind-win-was-a-fake-prompt"
subtitle: "How a 0/7 to 5/7 rewind cliff on production-planning vanished once I isolated a 1-line handback message."
summary: "In an early Terminal-Bench 4 pilot on production-planning, rewinding 3 steps jumped solves from 0/7 to 5/7 (p = 0.021). Rerunning cleanly without the harness's 1-line 'work was undone' notice killed the cliff (3/10 vs 1/10, p = 0.582), and pasting that exact line onto the unrewound checkpoint jumped solves from 1/10 to 4/10 with zero rewind."
date: "2026-12-10"
updated: "2026-12-17"
og_image: "/assets/img/post3/fig1_rewind_placebo.png"
thumb: "/assets/img/post3/fig1_rewind_placebo.png"
canary: "true"
---

Early in my checkpoint-branching experiments on DeepSeek V4.1 Flash, I hit what looked like a textbook rollback win on `production-planning` (`r00`): continuing from checkpoint 20 (`C20`) solved 0/7, while rewinding three steps back to checkpoint 17 (`C17`) solved 5/7 (`p = 0.021`). When I reran the comparison without a 1-line harness message that had only appeared on the rewind arm, the cliff vanished (3/10 vs 1/10, `p = 0.582`). Pasting that exact `"work was undone"` sentence onto checkpoint 20 while undoing nothing then jumped solves from 1/10 to 4/10, nearly matching 5/10 with an actual rewind plus the line.

<div class="note-block">
  <strong>Small-N caveat:</strong> All controlled follow-ups below use <code>n = 10</code> runs per arm on one task and one source rollout (<code>production-planning r00</code>, DeepSeek V4.1 Flash). Wide confidence intervals at <code>n = 10</code> debunk my earlier rewind claim without proving a universal prompt trick. The three cohorts below are kept strictly separate and never pooled.
</div>

## The early rewind cliff

In my Nov 3 pilot on `production-planning r00`, continuing from checkpoint 20 solved 0/7 (0.0%), while restoring checkpoint 17 solved 5/7 (71.4%, two-sided Fisher `p = 0.021`). Three details looked suspicious as soon as I checked the raw transcripts:

1. **Mixed feedback protocols.** Those 0/7 and 5/7 counts pooled earlier screen runs (which gave failing-test counts on rejected submissions) with newer branch runs (which gave neutral `"The task is not complete yet. Continue working."` feedback).
2. **No graded file changes between steps 17 and 20.** Diffing the saved workspaces showed steps 18 through 20 never modified any graded output file.
3. **A one-sided 1-line handback notice.** Every rewind arm automatically appended a bookkeeping message so the model knew its state had changed, whereas the plain continue arm at checkpoint 20 never saw that text:

```text
Notes carried over:
Part of your earlier work was undone or removed from view.
```

## Rerunning without the notice

To isolate whether rolling back from checkpoint 20 to checkpoint 17 actually helped, I ran a clean 60-run control gate ($27.60 total, zero errors, `n = 10` per arm) under one uniform protocol (neutral submission feedback and a 3-try no-improvement stop) with zero `"work was undone"` text on any arm:

- **Fresh start (`C0`).** 2/10 (20.0%), 95% Wilson CI [6%, 51%], $0.50/run.
- **Rewound to step 17 (`C17`), no notice.** 3/10 (30.0%), 95% CI [11%, 60%], $0.40/run.
- **Continue from step 20 (`C20`), no notice.** 1/10 (10.0%), 95% CI [2%, 40%], $0.42/run.
- **Continue from step 30 (`C30`), no notice.** 0/10 (0.0%), 95% CI [0%, 28%], $0.54/run.

Two extra state-swap arms at checkpoint 30 inside the same gate stayed equally flat: clearing chat to `C0` while keeping `C30` files solved 1/10, and resetting files to `C17` while keeping `C30` chat solved 0/10. Comparing `C17` (3/10) against `C20` (1/10) gave `p = 0.582`. Removing the extra status line and protocol mismatch erased the rewind cliff.

## Testing the line alone

To test the status line directly, I kept the exact same protocol and pasted `"Part of your earlier work was undone or removed from view."` onto checkpoint 20 while changing zero files and zero history. Across `n = 10` runs per arm (zero errors):

- **Checkpoint 20 + undo notice (zero rewind).** 4/10 (40.0%), 95% CI [17%, 69%], $0.33/run (`p = 0.303` vs clean `C20` 1/10).
- **Checkpoint 17 + undo notice (actual rewind + same line).** 5/10 (50.0%), 95% CI [24%, 76%], $0.31/run (`p = 0.650` vs clean `C17` 3/10).

<figure>
  <img src="/assets/img/post3/fig1_rewind_placebo.svg" alt="Horizontal bar chart grouped into three separate cohorts on production-planning r00. Cohort 1 (early pilot): C20 continue 0/7 vs C17 rewind with undo notice 5/7 (p = 0.021). Cohort 2 (clean control gate, zero undo notice): C0 2/10, C17 3/10, C20 1/10 (p = 0.582 vs C17), C30 0/10. Cohort 3 (1-line undo notice added): C20 with zero rewind plus undo text 4/10 vs C17 rewind plus undo text 5/10." />
  <figcaption><strong>Figure 1.</strong> Three strictly separated cohorts on <code>production-planning r00</code> (DeepSeek V4.1 Flash, never pooled). Removing the one-sided 1-line undo notice and protocol mix in Cohort 2 collapsed the early 5/7 vs 0/7 cliff down to 3/10 vs 1/10 (<code>p = 0.582</code>). In Cohort 3, pasting that exact undo sentence onto <code>C20</code> with zero rewind solved 4/10, within one run of rewinding to <code>C17</code> with the same sentence (5/10).</figcaption>
</figure>

Even pooling the two notice arms against the two clean arms (9/20 vs 4/20, `p = 0.176`), `n = 10` per cell is far too small to claim a general prompting trick. I also have not tested a length-matched neutral pause message (`"Re-check your work before continuing."`) to separate generic second-guessing from the specific `"undone"` wording.

## Text-matched harness controls

One bookkeeping sentence added only to tell the agent its checkpoint had moved carried most of the apparent gain I had credited to state rollback. Whenever a rewind, compaction, or memory tool injects even a single wrapper sentence that the baseline arm never sees, the evaluation bundles a state edit together with an unblinded prompt nudge.

Matching every intervention wrapper with a length-matched neutral line on the control arm takes five minutes to implement and keeps harness bookkeeping from showing up as fake algorithmic progress. This note sits alongside [wiping chat didn't fix my stuck agents](/notes/wiping-chat-didnt-fix-stuck-agents/) and [how a 12kb bug faked 936 agent runs](/notes/12kb-bug-faked-936-agent-runs/).
