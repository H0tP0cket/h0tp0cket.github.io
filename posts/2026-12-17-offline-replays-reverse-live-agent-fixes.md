---
title: "Offline replay and live agent search gave opposite results"
slug: "offline-replays-reverse-live-agent-fixes"
subtitle: "With 24 evaluations per run, retesting scored lower in frozen replay and higher in a four-task live pilot."
summary: "Retesting apparent wins lowered the mean final score by 1.1 points in replay. In live search it scored 5.5 points higher, mostly on one task. The pilot could not isolate why."
date: "2026-12-17"
updated: "2026-12-23"
og_image: "/assets/img/post5/fig1_offline_vs_live_reversal.png"
thumb: "/assets/img/post5/fig1_offline_vs_live_reversal.png"
---

An agent searching for a better solution has a fixed evaluation budget and noisy scores. Should it spend some of that budget rechecking a promising candidate, or use every evaluation to try a new one?

I compared **noisy greedy search**, which keeps an edit if its score beats the current file’s, with **paired confirmation**, which retests both files after an apparent win. Each retest costs one evaluation. Replaying 12 frozen greedy runs put confirmation **1.1 points behind** on mean final score. Running it live put it **5.5 points ahead**.

<div class="note-block">
  <strong>Most of the live difference came from one task.</strong> Confirmation finished 19.4 points ahead on VLIW stock and 0.1 to 1.6 points ahead on each of the other three tasks. The exploratory 95% t interval for the mean difference across four tasks was −9.3 to +20.3 points. Two tasks share the VLIW family. More seeds on these tasks cannot tell us how well the result generalizes.
</div>

## What the agent saw and what I measured

I ran Meta’s `muse-ember-1.1` on VLIW stock, VLIW v7, AHC014 and telemetry compression, with three seeds per task in each of four arms. All 48 runs used 24 evaluations each ($3.62 total). The run summaries recorded zero API errors and zero private-score leaks.

- **Clean scores** showed the agent the true score and kept the best file.
- **Noisy greedy** used noisy scores for both feedback and selection.
- **Paired confirmation** used noisy feedback and spent part of the same budget rechecking apparent wins.
- **Oracle retention** showed noisy scores in chat while the harness kept the file with the best true score among that run’s proposals.

I normalized each task so the starting checkpoint scored 0 and a strong reference scored 100. **Discovery** (`D`) is the best true score among all valid proposals, including rejected edits. **Final score** (`F`) is the true score of the file kept at the end. **Selection regret** (`S = D − F`) measures how much better the best proposal was.

<figure>
  <img src="/assets/img/post5/fig1_offline_vs_live_reversal.svg" alt="Paired confirmation versus noisy greedy at 24 evaluations. Mean final score fell from 34.8 to 33.7 in frozen replay and rose from 34.8 to 40.3 live. Live discovery averaged 42.4 versus 38.1. Oracle retention averaged higher discovery than clean scores on three tasks and lower on VLIW stock. The per-task table below gives all four arms." />
  <figcaption><strong>Figure 1.</strong> The upper panel uses the same noisy greedy baseline for both comparisons. The lower panel shows mean discovery across three seeds per task and arm. Oracle retention and clean search could generate different edits, so their comparison cannot isolate the effect of noisy feedback on reasoning.</figcaption>
</figure>

## What a frozen replay leaves out

In replay, the order of proposals is fixed. Retesting can improve which file wins, but it also leaves fewer proposals to choose from. In live search the agent edits the file it kept. Rejecting a good edit or accepting a regression can change what the agent tries next.

Live confirmation used 8.2 evaluations per run on retests (34%), leaving 15.8 new proposals on average versus 24 for greedy. Even so, discovery averaged 42.4 versus 38.1 (+4.3 points). Truncating clean runs to the corresponding proposal counts brought clean discovery down from 46.9 to 42.8, within 0.35 points of confirmation (42.761 vs 42.413 before rounding). Matching counts still leaves different files and histories.

I also tested the budget tradeoff in two subsets of an archive of 1,520,771 submitted attempts. Both comparisons used 24 evaluation slots and measured shortfall from the best candidate in the full window. Lower is better.

- **Repeated H100 kernel timings.** Across 438 solo histories, confirmation lost 7.01% versus 1.01% for greedy. The difference was 6.0 percentage points (exploratory 95% cluster bootstrap interval +5.1 to +7.0 across 56 source batches). Of the 7.01%, 6.19 points came from giving up 5.8 candidate slots and 0.82 from selection error. I used separate timing samples for selection and scoring. Charging a full slot for a timing repeat may overstate its cost.
- **Simulated noise.** Across 1,215 solo histories from 25 source/task combinations, mean shortfall was 1.945 noise standard deviations for confirmation versus 0.260 for greedy. I added independent Gaussian noise scaled to three times a task’s median improvement step, with a 3% fallback for sparse data. These history-weighted averages depend on which candidates the original agents generated.

## Why the mechanism remains unresolved

My original question was whether noisy scores in chat change an agent’s reasoning independently of which file it keeps. I first measured how much of the clean-to-noisy gap appeared in discovery. By definition,

`F_clean − F_noisy = (D_clean − D_noisy) + (S_noisy − S_clean)`.

Noisy greedy finished 12.1 points below clean search (34.8 vs 46.9). Lower discovery accounted for 8.8 points (72.5%) and added selection regret for 3.3. The clean-minus-noisy discovery gaps were 0.7 points on telemetry, 4.2 on AHC014, 12.6 on VLIW v7 and 17.7 on VLIW stock. The 95% paired t interval for the mean gap was −3.5 to +21.1 across four task means, versus +0.3 to +17.3 across 12 task-seed pairs. The seeds repeat the same tasks.

With oracle retention, mean discovery exceeded clean search on telemetry, AHC014 and VLIW v7. On VLIW stock, where noise was 9.27 times the median clean improvement step, it fell to 21.6 versus 46.2. The experiment log also records five and eight crashes before scoring in two of the three oracle runs.

Under the preregistered decision rule, the result was **inconclusive**. Keeping better code could help later proposals, but each arm generated its own candidates. To isolate the effect of feedback, I’d need to vary the score shown at the same checkpoint, hold the next input file fixed and compare the next edits.

Earlier work covers [winner’s curse and lock-in](https://arxiv.org/abs/2610.09239), [exploration versus confirmation](https://arxiv.org/abs/2610.25111) and [statistical acceptance rules](https://arxiv.org/abs/2612.15967). With the narrower mechanism still unresolved, I paused before spending an estimated $200 on follow-ups.

## When I would use replay

Replay can test a decision made after the last edit. On the H100 histories, rechecking the two finalists with two extra evaluations reduced mean loss to 0.92%, close to 0.90% for measuring every candidate twice (48 evaluations). Most of the two-finalist gain came from one task, SwinMLP.

I’ve seen similar limits in two separate experiments. In a 220-prompt study with Codex and Claude, the models abandoned good edits 10% of the time at a displayed change of +0.05 noise standard deviations and 60% at −0.05, without a warning. With factual noise warnings, the models retested 55% of edits at each of those two scores and 80% to 100% in the other three conditions. Those prompts measured one decision. In Terminal-Bench 4, an Opus observer chose rewind in 18 of 28 offline reviews. Executing its choices live solved 2/6, tying plain continuation.

When a decision changes the file or conversation the agent sees next, I’d check the ranking in live runs before relying on it.

<details>
  <summary>Per-task means and replay results (48 live runs, 12 frozen histories)</summary>

Scores are discovery / final score. Parentheses in the confirmation column give mean proposal counts. Noise is the injected relative standard deviation, and `sigma/step` compares it with the median clean improvement step. The family mean weights the two VLIW tasks together. The equal-proposal row compares runs truncated to match confirmation’s proposal budget. Values are rounded independently.

| Task / Summary | Noise (`sigma/step`) | Clean `D` / `F` | Noisy greedy `D` / `F` | Paired confirmation `D` / `F` (proposals) | Oracle retention `D` / `F` |
| --- | --- | --- | --- | --- | --- |
| `telemetry` (`0.35%`) | `0.54x` | `41.0` / `41.0` | `40.3` / `39.7` | `40.2` / `39.8` (`16.0`) | `46.3` / `46.3` |
| `ahc014` (`3.0%`) | `2.50x` | `42.5` / `42.5` | `38.3` / `36.9` | `40.8` / `37.7` (`14.0`) | `45.9` / `45.9` |
| `vliw_v7` (`2.4%`) | `2.32x` | `58.0` / `58.0` | `45.5` / `44.8` | `49.8` / `46.4` (`15.3`) | `59.4` / `59.4` |
| `vliw_stock` (`12.6%`) | `9.27x` | `46.2` / `46.2` | `28.5` / `17.8` | `38.8` / `37.2` (`18.0`) | `21.6` / `21.6` |
| **4-task mean (24 evals)** | n/a | `46.9` / `46.9` | `38.1` / `34.8` | `42.4` / `40.3` (`15.8`) | `43.3` / `43.3` |
| **3-family mean (24 evals)** | n/a | `45.2` / `45.2` | `38.5` / `36.0` | `41.8` / `39.8` (`15.6`) | `44.2` / `44.2` |
| **Equal-proposal mean (`15.8`)** | n/a | `42.8` / `42.8` | `36.2` / `31.6` | `42.4` / `40.3` (`15.8`) | `40.3` / `40.3` |
| **Frozen replay of noisy greedy** | n/a | n/a | `38.1` / `34.8` | n/a / `33.7` (`16.0`) | n/a |

</details>

## References

- Hu and Tang, [*The Winner's Curse in LLM Self-Improvement Loops: Selection Noise, Lock-in, and Acceptance Rules*](https://arxiv.org/abs/2610.09239) (arXiv:2610.09239, Oct 2026)
- Karim and Keon, [*Explore or Confirm? LLM Agents Misallocate Measurements Under Noise*](https://arxiv.org/abs/2610.25111) (arXiv:2610.25111, Oct 2026)
- Jalaian and Dasari, [*Your Research Loop Is Measuring Noise: Accept Rules for Autonomous Experimentation*](https://arxiv.org/abs/2612.15967) (arXiv:2612.15967, Dec 2026)
