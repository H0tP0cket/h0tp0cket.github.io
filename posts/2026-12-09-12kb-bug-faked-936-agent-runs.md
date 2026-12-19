---
title: "how a 12kb bug faked 936 agent runs"
slug: "12kb-bug-faked-936-agent-runs"
subtitle: "Why simple activity signals that looked predictive of failing runs collapsed to 0.50 AUROC once I audited my parser and prefix windows."
summary: "An early scan of coding-agent traces made simple edit-ratio heuristics look predictive of failure. Auditing 936 non-oracle runs turned up a size_bytes > 12000 parser bug dropping 3.6% of tool calls (mostly large heredoc edits), stopping-length bias, and 96 mixed-in oracle runs; fixing all three collapsed pre-submit predictors straight to a 0.50 coin flip."
date: "2026-12-09"
updated: "2026-12-17"
og_image: "/assets/img/post2/fig1_signal_collapse.png"
thumb: "/assets/img/post2/fig1_signal_collapse.png"
canary: "true"
---

I wanted a cheap, no-LLM stall detector for my Terminal-Bench 4 runs using basic shell telemetry like edit share, step count, and test frequency. My first script made edit share look predictive across 11 of 14 task-model pairs, until an audit across 936 non-oracle runs caught three silent bugs in my own pipeline. Once fixed, every shallow pre-failure metric collapsed straight to a 0.50 coin flip.

Only two signals survived the audit, and both appeared only after a run had already failed its first submission. Resubmitting without modifying any file was a sharp but rare flag, while re-editing the same file over and over showed a weak split (0.629 macro AUROC, where 0.50 is random chance and 1.00 is perfect separation).

## An apparent early signal

My first pass scanned 587 completed runs across 14 mixed task-model pairs. Passing runs showed a higher edit share (fraction of shell commands modifying files) in 11 of 14 pairs, while failing runs issued more total commands in 9 of 14 pairs and hit more tool-format errors in 10 of 14 pairs.

Before trusting that pattern as an online stall trigger, I audited the full pool of 936 non-oracle worker runs (76 natural runs and 860 branches across original DeepSeek V4.1 Flash, Claude Opus 5.5 at medium effort, and Claude Haiku 5.5, with zero Oct 17 snapshot runs). Three quiet confounds were doing almost all of the work.

## Three pipeline confounds

### The 12KB parser cutoff

To keep a quick SQLite blob scan fast, I had written a two-line skip for large event records:

```python
if (ref.get("size_bytes") or 0) > 12000:
    continue
```

That line silently discarded 1,530 out of 42,929 tool calls (3.6%). A 3.6% drop looks harmless until you inspect what sits inside those large records: big heredoc writes replacing full scripts or SQL files in a single command. Dropping them skewed edit ratios enough to flip the direction of edit share on 4 of the 14 task-model pairs.

### Stopping-length bias

Comparing complete passing trajectories against complete failing trajectories leaks the final outcome straight into the features. Passing runs stopped right after a working submission (averaging 1.77 submissions in the earlier scan), whereas failing runs kept retrying until the cap (averaging 2.54 submissions). Full-run ratios mix early behavior with late retry thrashing.

To test whether telemetry predicts failure before termination, every run has to be sliced on matched prefixes. Window A covers the start through the first submission (plus fixed step prefixes `1..K`) before any verdict arrives, and Window B covers the interval between a failed first submission and the second submission among runs that reached a second try.

### Stray oracle runs

My recursive directory walk over branch stores accidentally pulled in 96 privileged oracle-hint runs. Because those runs were given direct diagnostic hints, they solved quickly in a handful of edits and injected fake separation between passing and failing traces.

## What survived the audit

After switching to a lossless parser, removing all 96 oracle runs, stratifying by feedback protocol, and slicing strictly into matched prefixes across the 936 non-oracle runs, pre-failure predictability disappeared. Across every task-model stratum, shallow shell activity stopped separating eventual passes from failures before the first submission verdict arrived.

<figure>
  <img src="/assets/img/post2/fig1_signal_collapse.svg" alt="Three-panel chart across 936 lossless non-oracle runs. Panel (a) shows pre-failure Window A metrics collapsing to chance (LOTO logistic regression 0.375 weighted, steps before first submit 0.497, edit share 0.506 within exact checkpoint and protocol) while only same-file re-editing survives weakly in Window B (0.578 LOTO weighted, 0.624 exact checkpoint and protocol weighted, 0.629 macro). Panel (b) shows the sharp Window B zero-edit flag (0/40 passing vs 16/172 failing, p < 1e-5). Panel (c) summarizes the three removed confounds (12KB parser cutoff, stopping-length censoring, and 96 stray oracle runs)." />
  <figcaption><strong>Figure 1.</strong> Three-panel audit across 936 non-oracle runs (DeepSeek V4.1 Flash, Claude Opus 5.5, Claude Haiku 5.5). Panel (a): after cleaning the pipeline, every Window A pre-submit metric falls near or below 0.50 chance (LOTO L2 logistic regression 0.375 weighted), and only repeated same-file editing survives weakly in Window B (0.629 macro / 0.624 weighted within exact checkpoint and protocol cells). Panel (b): the only sharp Window B flag is resubmitting with zero edits (0/40 passing vs 16/172 failing under workspace-fail feedback, <code>p &lt; 1e-5</code>). Panel (c): the three confounds removed from the naive scan (12KB cutoff dropping 1,530 tool calls, stopping-length bias, and 96 stray oracle runs).</figcaption>
</figure>

In Window A (before the first submission and on fixed `1..K` prefixes), zero shallow features separated passing from failing runs:

- **Steps before submit #1.** Weighted AUROC landed at 0.497 (`p = 0.912`).
- **Edit share.** Weighted AUROC was 0.557 (`p = 0.051`) across pooled strata and collapsed to 0.506 (`p = 0.842`) within exact checkpoint and protocol cells.
- **All other shallow counts.** Every remaining shell activity count sat between 0.45 and 0.56.
- **Combined linear model.** Leave-one-task-out (LOTO) L2 logistic regression across all shallow features scored 0.412 macro and 0.375 weighted AUROC, worse than random on unseen tasks.

In Window B (between a failed submit #1 and submit #2), only two signals remained:

1. **Resubmitting with zero edits.** Under workspace-fail feedback, 0/40 (0.0%) passing runs resubmitted without modifying any file versus 16/172 (9.3%) failing runs (`p < 1e-5`). The signal is clean and obvious, with low coverage.
2. **Repeatedly editing the same file.** Among runs that made at least one edit between submissions, re-editing the same file predicted failure with an inverted AUROC of 0.629 macro and 0.624 weighted (`p = 0.0013` within exact checkpoint and protocol cells), and 0.607 macro / 0.578 weighted under LOTO. That reflects real tunnel vision, yet remains too noisy on its own to trigger expensive interventions.

## Checks I run now

A biased 3.6% parser drop, full-run length censoring, and one stray oracle folder were enough to turn random shell counts into a convincing detector across hundreds of traces. Before trusting any trajectory classifier or stall heuristic now, I run four checks: assert zero skipped event blobs in the parser, slice features strictly at equal pre-verdict prefixes, filter arm metadata explicitly instead of walking storage folders recursively, and report leave-one-task-out scores so task difficulty cannot masquerade as agent behavior.

Companion notes from the same logs cover [wiping chat didn't fix my stuck agents](/notes/wiping-chat-didnt-fix-stuck-agents/) and [my rewind win was actually a fake prompt](/notes/rewind-win-was-a-fake-prompt/).
