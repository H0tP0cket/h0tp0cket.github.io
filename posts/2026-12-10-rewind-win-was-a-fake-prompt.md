---
title: "my rewind win was actually a fake prompt"
slug: "rewind-win-was-a-fake-prompt"
subtitle: "How a 1-line handback message faked a 0/7 to 5/7 rewind cliff, why it worked at step 20, and why deliberate doubt prompts failed elsewhere."
summary: "An early 0/7 to 5/7 rewind win on production-planning vanished (3/10 vs 1/10, p = 0.582) once I removed a one-sided 'work was undone' status line, and pasting that line onto the unrewound checkpoint jumped solves from 1/10 to 4/10. Inspecting the traces shows why an interruption cue nudged a pre-commitment checkpoint while six deliberate suspicion prompts failed after agents committed to code."
date: "2026-12-10"
updated: "2026-12-18"
og_image: "/assets/img/post3/fig1_rewind_placebo.png"
thumb: "/assets/img/post3/fig1_rewind_placebo.png"
canary: "true"
---

Early in my checkpoint-branching experiments on DeepSeek V4.1 Flash, I hit what looked like a textbook rollback win on `production-planning` (`r00`): continuing from checkpoint 20 (`C20`) solved 0/7, while rewinding three steps back to checkpoint 17 (`C17`) solved 5/7 (`p = 0.021`). When I reran the comparison without a 1-line harness message that had only appeared on the rewind arm, the cliff vanished (3/10 vs 1/10, `p = 0.582`). Pasting that exact `"work was undone"` sentence onto checkpoint 20 while undoing nothing then jumped solves from 1/10 to 4/10, nearly matching 5/10 with an actual rewind plus the line.

That raised an obvious follow-up question: if one accidental line of doubt could move `production-planning`, can you simply prompt stuck coding agents to question their own work? Across six follow-up suspicion, skepticism, and warning prompt tests on Claude Opus 5.5, DeepSeek V4.1 Flash, Claude Haiku 5.5, GPT-6 Luna, and Codex, deliberate doubt prompts failed almost everywhere once an agent had committed to code.

<div class="note-block">
  <strong>Small-N caveat:</strong> All controlled rewind follow-ups below use <code>n = 10</code> runs per arm on one task and one source rollout (<code>production-planning r00</code>, DeepSeek V4.1 Flash). Wide confidence intervals at <code>n = 10</code> debunk my earlier rewind claim without proving a universal prompt trick. The three cohorts below and the six follow-up prompt tests are kept strictly separate and never pooled across models or feedback protocols.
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

## Why that line worked at C20

Reading the raw transcripts around `C20` shows three specific conditions that did not hold in later locked-in stalls. First, Flash was still pre-commitment with zero sunk cost: by step 20 it had only dumped tables to `/tmp/q/` and checked whether seven Python solver libraries were installed, with zero SQL files written (those started at step 23), zero database writes (step 24), and zero failed submissions (step 45). Second, both competing interpretations were already sitting in mind inside two steps of reasoning (steps 18 and 19), where the model weighed full-quantity single-operation scheduling against summing all remaining routing operations with partial quantities before rolling into the partial-quantity rule on momentum. Left uninterrupted at `C20`, 9 of 10 runs went straight to coding that partial plan, whereas the lone clean `C20` solver paused on its own at step 1 (`"Before optimizing, let me pause and reconsider the whole problem interpretation once more"`).

The third condition was framing: `"Part of your earlier work was undone or removed from view."` landed as an external environment break rather than criticism of the agent's logic. In all four solving runs of the `C20` plus notice arm, Flash immediately treated the message as a state or context interruption (`"The context was truncated/lost mid-task"` or `"The system says part of my earlier work was undone"`), ran `ls` on `/tmp/q` and `/app/output` on step 1, and re-derived its plan from the tables instead of coasting on step-19 momentum. Even with all three conditions lined up, 4/10 versus 1/10 (`p = 0.303`, and pooled 9/20 vs 4/20, `p = 0.176`) sits inside small-sample variance, so mixed protocols and small-n luck drove part of the original 0/7 to 5/7 gap too.

## Why doubt prompts failed elsewhere

Once I moved past that pre-commitment checkpoint and deliberately prompted agents to be skeptical across six other settings, doubt prompts almost never unstuck a genuinely locked-in run. The table below summarizes all six tests across Claude Opus 5.5, DeepSeek V4.1 Flash, Claude Haiku 5.5, GPT-6 Luna, and Codex.

| Prompt or Wording Test | Model and Setting | Result | Observed Behavior |
| --- | --- | --- | --- |
| Adversarial self-audit in stuck chat | Claude Opus 5.5 (`med`), 2 locked-in states | `0/6` vs `0/6` Continue (`$1.03`) | Defended prior work; fresh read-only audit solved `5/6` (`p = 0.0152`) unless FPs poisoned runs (`0/6` vs `2/5`) |
| Pre-mistake skepticism prompt | Claude Opus 5.5 (`med`), 4 pre-mistake cuts | `0/8` (`$0.55`) | Spec-over-docstring and adversarial check rule failed to prevent the wrong turn |
| Explicit `"This run looks stalled."` review | DeepSeek V4.1 Flash, 3 stalls, 24 reviews | `0/24` rewinds; `1/6` & `2/6` vs `2/6` | Changed nothing in `20/24` reviews (`12/24` saw the explicit stall warning) |
| Explicit failure vs. neutral wording | Flash (`n = 8`/task) and Haiku 5.5 (`n = 16`) | Flash `3/8 -> 5/8`, `0/8 -> 2/8`; Haiku `0/16` vs `0/16` | Small Flash bump, zero lift on Haiku while early surrenders rose (`11/16` vs `8/16`) |
| Visible "tombstone" on dropped approach | Flash + GPT-6 Luna (`n = 32` states) | `0.000` solve delta (`+0/-0`) | Keeping anchor + last failing output matched silent removal (`-0.001` best score) |
| Factual `+-sigma` score-noise warning | Codex + Claude, single-step optimization | Abandon `60-85%` -> `5%`; retest `80-100%` | Cut premature drop via compulsive retesting (`0%` explore at `5x` noise) |

Four concrete mechanisms explain why those six prompts stalled or backfired:

- **Sunk-cost rationalization after commitment.** Opus adversarial self-audit inside a stuck chat (0/6, avg $1.03, tying Continue) and Flash `"This run looks stalled."` reviews (0/24 rewinds, 20/24 unchanged; 1/6 Ledger and 2/6 Context vs 2/6 Continue) happened after 12 to 100 steps of writing and defending code. Re-reading its own prior arguments made the worker defend them rather than pivot. Only pasting an independent read-only audit from a fresh zero-history Opus instance broke lock-in on those exact states (5/6, `p = 0.0152`), though hallucinated false positives on two other states dropped solves from 2/5 to 0/6.
- **Blind spots outside the hypothesis space.** Opus pre-mistake skepticism (0/8, $0.55) could not uncover bugs hidden behind misleading docstrings or missed policy rules, because the model wrote adversarial checks that mirrored its own misconception. Leaving a visible "tombstone" note summarizing a dropped approach's anchor decision and last error across 32 paired states on Flash and GPT-6 Luna changed nothing either (0.000 solve delta, -0.001 best score).
- **Early surrender on weaker models.** Swapping neutral `"The task is not complete yet. Continue working."` feedback for explicit failure wording gave small `n = 8` bumps on Flash (`mvcc-lsm-compaction` 3/8 to 5/8; a second stateful task 0/8 to 2/8), yet scored 0/16 versus 0/16 on Haiku 5.5 across four tasks while increasing early quitting from 8/16 to 11/16.
- **Paralysis without stronger evidence.** Warning Codex and Claude that a single-step optimization score had `+-sigma` measurement noise cut premature abandonment from 60% to 85% down to 5%, only by flipping both models into 80% to 100% compulsive retesting (0% continued exploration at 5x noise) instead of calibrated skepticism.

## When suspicion nudges actually help

Putting `C20` beside those six failures narrows where doubt nudges work: before code and rationalizations pile up, when the model already holds competing interpretations in view, and when the base model is strong enough to re-derive a plan instead of quitting or looping on retests. Once an agent has committed files and defended them across failed submissions, nagging the stuck chat rarely moves it; escaping real lock-in takes fresh eyes (guarded against false positives) or direct execution evidence contradicting the wrong belief.

Three controls I designed never ran live and belong in the open: a same-length neutral pause placebo (`"Notes carried over:\nRe-check your work before continuing."`) on `production-planning` to separate generic second-guessing from the `"work was undone"` wording, multi-task replication of the undo line beyond `production-planning r00`, and an Opus 5.5 neutral-versus-explicit-failure wording check that passed a $0 dry run without launching live. Even with those gaps, the harness rule holds: one-sided status lines can manufacture fake rollback gains, so every rewind, compaction, or memory eval needs text-matched placebos on the baseline arm and strictly unpooled protocols. A companion forensic note from the same logs covers [how a 12kb parser bug faked 936 agent runs](/notes/12kb-bug-faked-936-agent-runs/).
