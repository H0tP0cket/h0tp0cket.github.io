---
title: "how a 12kb bug faked 936 agent runs"
slug: "12kb-bug-faked-936-agent-runs"
subtitle: "Why simple activity signals that looked predictive of failing runs collapsed to 0.50 AUROC once I audited my parser and prefix windows."
summary: "An early scan of coding-agent traces made simple edit-ratio heuristics look predictive of failure. Auditing 936 non-oracle runs turned up a size_bytes > 12000 parser bug dropping 3.6% of tool calls (mostly large heredoc edits), stopping-length bias, and 96 mixed-in oracle runs; fixing all three collapsed pre-submit predictors straight to a 0.50 coin flip."
date: "2026-12-09"
updated: "2026-12-18"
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

## Even LLM monitors miss stalls

At first I figured the 0.50 collapse happened only because shell counts are too crude and a learned monitor would see what my heuristics missed. Several 2026 studies now show that trained monitors hit the exact same wall inside a single task. Across 147,002 coding-agent traces spanning four model-framework setups, [Srinivasan et al. (2026)](https://arxiv.org/abs/2610.35971) tested linear count models, initial-turn embeddings, task-conditional rankers, and a fine-tuned `Qwen3-0.6B` monitor; at 20k tokens across 32,406 attempts, mean within-task AUC sat at 0.50 (`[0.48, 0.51]`). Apparent gains from score-guided restarting came from sorting easy tasks from hard ones rather than spotting bad attempts within a task (which added -0.11 to +0.24 percentage points), and uninterrupted continuation beat both restart policies in 216 of 224 tested budget-threshold settings.

[EsfandyariDoulabi et al. (2026)](https://arxiv.org/abs/2610.05572) pinpointed the statistical illusion behind published 0.85 to 0.94 pooled AUROCs: over 99.93% of positive-negative pairs in pooled evaluations compare runs from different tasks rather than passing versus failing runs on the same task. A difficulty oracle that never sees the current run reaches up to 0.945 pooled AUROC while sitting at chance within a task. Across trajectory predictors, released monitors, and hidden-state probes, early within-task AUROC stays around 0.50 to 0.55, far below the 0.84 to 0.93 needed for early stopping to save compute. That mirrors what happened to my own edit share metric above, which hovered at 0.557 when pooled across strata and dropped to 0.506 inside the exact same checkpoint and protocol cell.

Handing full trajectories to frontier LLM judges does not solve the detection bottleneck either. On 150 SWE-bench Verified tasks, [Shen et al. (2026)](https://arxiv.org/abs/2610.17633) found that judges from different model lineages agreed on the exact failure step in only 21 of 57 cases, while the newest judges flagged mistakes in 8/10 and 10/10 runs that actually succeeded. For 66% of judge-labeled steps, the agent's true success probability did not drop; only 7 of 188 judge answers named the decisive point of no return, and restarting at judge labels changed success by -0.08 to -0.03. Even high offline accuracy does not guarantee safe online action: [Vasudev et al. (2026)](https://arxiv.org/abs/2602.03338) showed a binary LLM critic with 0.94 offline AUROC caused up to a 26 percentage point drop during live mid-run intervention because false-positive interruptions broke runs that would have succeeded.

My own trajectory logs hit both judge miscalibration and noisy outcome labels directly. In an earlier 889-branch state-recomposition sweep across 48 judge-flagged coding stalls (20 tasks on DeepSeek V4.1 Flash and GPT-6 Luna), 37 of 48 flagged stalls (77%) had no real recovery headroom: 14 were unsolvable ceiling states (0% solved across pre-stall resamples and all 18 intervention arms) and 23 were early-origin states where plain continuation already solved 59%, leaving only 11 of 48 genuinely recoverable stalls. Final pass/fail labels hid agent behavior as well: across 66 natural Terminal-Bench 4 runs, 4 reached 100% passing workspaces without ending in submitted solves, including Claude Haiku 5.5 sitting on a passing workspace for 45 straight checkpoints until hitting its $4 budget cap and DeepSeek V4.1 Flash passing 7/7 checks on `session-window-debug` before reverting its own fix to match a misleading starter docstring.

## Checks I run now

A biased 3.6% parser drop, full-run length censoring, and one stray oracle folder were enough to turn random shell counts into a convincing detector across hundreds of traces. Before trusting any trajectory monitor or stall heuristic now, I run five checks: assert zero skipped event blobs in the parser, slice features strictly at equal pre-verdict prefixes, filter arm metadata explicitly instead of walking storage folders recursively, measure discrimination strictly within the same task rather than on pooled pairs, and test any intervention live so false-positive disruptions show up in final solve rates.

A companion forensic note from the same logs covers [how my earliest rewind win turned out to be a 1-line prompt artifact](/notes/rewind-win-was-a-fake-prompt/).

## References

- Vasudev et al., [*Accurate Failure Prediction in Agents Does Not Imply Effective Failure Prevention*](https://arxiv.org/abs/2602.03338) (arXiv:2602.03338, Feb 2026)
- EsfandyariDoulabi et al., [*Disentangling Task Difficulty from Run-Level Failure in Agent Failure Prediction*](https://arxiv.org/abs/2610.05572) (arXiv:2610.05572, Oct 2026)
- Shen et al., [*Executable Prefix Values for Locating Agent Failures*](https://arxiv.org/abs/2610.17633) (arXiv:2610.17633, Oct 2026)
- Srinivasan et al., [*Continue or Restart? The Limits of Early Failure Prediction in Coding Agents*](https://arxiv.org/abs/2610.35971) (arXiv:2610.35971, Oct 2026)
