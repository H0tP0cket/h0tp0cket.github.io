---
title: "offline replays got the sign backwards on noisy agent search"
slug: "offline-replays-reverse-live-agent-fixes"
subtitle: "Why frozen trajectory replays predicted paired confirmation would hurt under noisy feedback, while live closed-loop runs flipped the sign."
summary: "Offline replays across 1.52M archived submissions and shadow replays of my own noisy runs predicted that paired confirmation hurts fixed-budget search. In a 48-run live pilot on muse-ember-1.1, live confirmation flipped the sign (+5.5 final score, +4.3 discovery) despite burning 34% of evaluations on retests, because protecting the live incumbent compounds across later proposals."
date: "2026-12-17"
updated: "2026-12-17"
og_image: "/assets/img/post5/fig1_offline_vs_live_reversal.png"
thumb: "/assets/img/post5/fig1_offline_vs_live_reversal.png"
---

When testing retesting rules for autonomous optimization agents under noisy scores, frozen offline trajectory replays gave a unanimous verdict: spending fixed evaluation budget to retest apparent wins loses badly to plain noisy greedy search because every retest sacrifices a new candidate edit. That prediction held across 1.52 million archived optimization submissions (including 438 real H100 GPU kernel timing trajectories) and held again when I shadow-replayed my own noisy runs. Once I put paired confirmation inside the live agent loop across 48 runs on Meta's `muse-ember-1.1` (4 tasks, 24 evaluations per run, $3.62 total), the sign reversed: live paired confirmation beat plain noisy greedy by +5.5 points on final kept score (40.3 vs 34.8) and +4.3 points on best true solution discovered (42.4 vs 38.1), even after burning 34% of its budget on retests (15.8 new proposals vs 24.0).

Three Oct to Dec 2026 papers already established the main selection-noise effects in LLM optimization loops: winner's curse and lock-in ([Hu and Tang, 2026](https://arxiv.org/abs/2610.09239)), explore-versus-confirm budget misallocation ([Karim and Keon, 2026](https://arxiv.org/abs/2610.25111)), and statistical accept rules ([Jalaian and Dasari, 2026](https://arxiv.org/abs/2612.15967)). I am not claiming any of those as new. My pilot actually tested a narrower question, whether noisy scores independently corrupt an agent's reasoning even after fixing which code gets kept, landed inconclusive on that hypothesis, and turned up a sharper evaluation lesson along the way.

<div class="note-block">
  <strong>Small-N caveat:</strong> The live pilot covers 4 optimization tasks across 3 families (VLIW stock, VLIW v7, AHC014, and telemetry compression) with 3 seeds per arm (12 runs per arm, 48 total, 0 errors, 0 private-score leaks) on one model (<code>muse-ember-1.1</code>). Independent tasks are the real unit of proof, so 4-task confidence intervals are wide (clean vs noisy discovery 95% CI [-3.5, +21.1] across 4 tasks; [+0.3, +17.3] across 12 paired runs).
</div>

## Separating discovery from selection

To track where noise does its damage, every trajectory splits cleanly into three task-normalized numbers (where the starting checkpoint equals 0 and a strong reference equals 100): best true quality ever proposed across all valid edits (`D`), true quality of the final kept file (`F`), and selection regret (`S = D - F`). Total noise damage breaks apart with zero remainder as `(F_clean - F_noisy) = (D_clean - D_noisy) + (S_noisy - S_clean)`.

Under per-task calibrated noise (0.35% on telemetry, 2.4% on VLIW v7, 3.0% on AHC014, and 12.6% on VLIW stock), plain noisy greedy lost 12.1 points on final quality relative to clean scores (46.9 down to 34.8). Worse discovery accounted for 8.8 points (72.5% of the total drop, 46.9 down to 38.1), appearing on all 4 tasks and scaling with the realized ratio of noise to median clean improvement step: +0.7 points on telemetry (0.54x), +4.2 on AHC014 (2.50x), +12.6 on VLIW v7 (2.32x), and +17.7 on VLIW stock (9.27x).

## Why offline replays flip sign

Offline replay freezes the sequence of future proposals, so any evaluation spent retesting can only shrink the candidate pool you get to inspect. Across 438 real H100 GPU kernel timing trajectories at 24 evaluations, offline paired confirmation lost 7.0% versus 1.0% for plain greedy (+6.0 percentage points worse, 95% CI [+5.1, +7.0]), losing 6.2% to sacrificing 5.8 exploration slots and only 0.8% to selection error. Across 1,215 solo trajectories over 25 tasks at 3x-step noise, fixed-budget paired confirmation lost 1.95 sigma versus 0.26 sigma for greedy. Shadow-replaying my own 12 live noisy trajectories gave the exact same wrong prediction, dropping final score from 34.8 down to 33.7.

Inside a live closed loop, future edits are not frozen: every new proposal mutates whatever file the harness currently keeps as the incumbent. Plain noisy greedy suffered false rejects that stranded it on stale code and false accepts that overwrote working code with lucky regressions. Live paired confirmation spent 8.2 evaluations per run retesting apparent wins (leaving 15.8 proposals instead of 24.0), yet keeping bad edits out of the working file compounded across every subsequent step. Truncating clean search to the exact same 15.8 proposals narrowed the discovery gap between clean search and live paired confirmation to 0.4 points (42.8 vs 42.4).

<figure>
  <img src="/assets/img/post5/fig1_offline_vs_live_reversal.svg" alt="Two-panel chart. Left compares frozen shadow replay on the 12 noisy runs (paired confirmation dropping final quality from 34.8 to 33.7, -1.1 pts) against the live closed-loop result on muse-ember-1.1 (live paired confirmation jumping final quality from 34.8 to 40.3, +5.5 pts, and discovery from 38.1 to 42.4 despite burning 34% of evaluations on retests). Right shows best discovered quality D across all 4 tasks (telemetry, AHC014, VLIW v7, VLIW stock) for Clean scores, Noisy greedy, Live paired confirmation, and Oracle clean retention." />
  <figcaption><strong>Figure 1.</strong> Left: sign reversal between offline replay and closed-loop execution on <code>muse-ember-1.1</code> (48 runs, 24 evaluations/run). Shadow-replaying the 12 live noisy trajectories predicted paired confirmation would lower final score (-1.1 pts, mirroring larger offline corpora), while running paired confirmation live lifted final score by +5.5 pts (34.8 to 40.3) and discovery by +4.3 pts (38.1 to 42.4) despite spending 34% of evaluations on retests. Right: per-task discovery across all four arms; Oracle clean retention matched or beat Clean scores on 3 of 4 tasks, failing only on extreme-noise VLIW stock (12.6% sigma).</figcaption>
</figure>

## Why I paused this branch

The fourth arm tested my original cognitive-distortion question directly: in Oracle clean retention, the agent still saw noisy scores in its chat history while the harness secretly kept whichever code file had the true highest score. If noisy feedback in chat were independently derailing the agent's thinking, keeping the true best file should still leave a large discovery deficit. Instead, Oracle clean retention matched or beat Clean scores on 3 of 4 tasks (VLIW v7: 59.4 vs 58.0; AHC014: 45.9 vs 42.5; telemetry: 46.3 vs 41.0). It dropped only on extreme-noise VLIW stock (9.3x step size: 21.6 vs 46.2), where 2 of 3 seeds also hit 5 and 8 pre-score crashes alongside explicit score-driven abandonment.

That landed the pilot cleanly in the preregistered inconclusive zone. At moderate noise (roughly 2.3x to 2.5x step size), code-state retention accounts for nearly all live discovery damage, and isolating any pure belief scar would require matched-code counterfactuals at high noise. Paired with the three Oct to Dec 2026 papers already covering selection noise and accept rules, pausing this branch saved roughly $200 that would have chased a crowded, narrow effect.

## Ranking online loops offline

This is the third time in my logs that a frozen or single-step proxy mispredicted a live closed-loop agent. Single-step score-flip prompts (`n = 220` across Codex and Claude) showed a +50 percentage-point abandonment jump right across zero (+0.05 sigma vs -0.05 sigma) and 80% to 100% compulsive retesting under factual noise warnings, whereas code retention dominated the live runs. In [my earlier stall work](/notes/wiping-chat-didnt-fix-stuck-agents/), an external Opus observer chose to rewind in 18 of 28 offline trajectory reviews, yet running its live choices solved 2/6, tying plain continuation. Here, frozen shadow replay predicted a -1.1 point loss while the live loop produced a +5.5 point gain.

Offline replays stay useful when extra verification does not alter the trajectory, such as rechecking the top 2 finalists at the end of a run (adding +2 evaluations captured almost the full benefit of doubling the budget on the H100 corpus: 0.92% loss vs 0.90% at 48 evals, compared to 1.01% greedy). Once a selection or filtering rule changes the file or conversation fed into the next prompt, frozen-log rankings can point backwards, so any online policy needs a closed-loop check before you ship it.

<details>
  <summary>Raw 4-arm per-task table (muse-ember-1.1, 48/48 runs, $3.62 total)</summary>

| Task / Summary | Noise (`sigma/step`) | Clean `D` / `F` | Noisy greedy `D` / `F` | Live paired confirm `D` / `F` (props) | Oracle clean retention `D` / `F` |
| --- | --- | --- | --- | --- | --- |
| `telemetry` (`0.35%`) | `0.54x` | `41.0` / `41.0` | `40.3` / `39.7` | `40.2` / `39.8` (`16.0`) | `46.3` / `46.3` |
| `ahc014` (`3.0%`) | `2.50x` | `42.5` / `42.5` | `38.3` / `36.9` | `40.8` / `37.7` (`14.0`) | `45.9` / `45.9` |
| `vliw_v7` (`2.4%`) | `2.32x` | `58.0` / `58.0` | `45.5` / `44.8` | `49.8` / `46.4` (`15.3`) | `59.4` / `59.4` |
| `vliw_stock` (`12.6%`) | `9.27x` | `46.2` / `46.2` | `28.5` / `17.8` | `38.8` / `37.2` (`18.0`) | `21.6` / `21.6` |
| **4-task mean (24 evals)** | n/a | `46.9` / `46.9` | `38.1` / `34.8` | `42.4` / `40.3` (`15.8`) | `43.3` / `43.3` |
| **3-family mean (24 evals)** | n/a | `45.2` / `45.2` | `38.5` / `36.0` | `41.8` / `39.8` (`15.6`) | `44.2` / `44.2` |
| **Equal-proposal mean (`15.8`)** | n/a | `42.8` / `42.8` | `36.2` / `31.6` | `42.4` / `40.3` (`15.8`) | `40.3` / `40.3` |
| **Shadow replay on Noisy runs** | n/a | n/a | `38.1` / `34.8` | n/a / `33.7` (`16.0`) | n/a |

</details>

## References

- Hu and Tang, [*The Winner's Curse in LLM Self-Improvement Loops: Selection Noise, Lock-in, and Acceptance Rules*](https://arxiv.org/abs/2610.09239) (arXiv:2610.09239, Oct 2026)
- Karim and Keon, [*Explore or Confirm? LLM Agents Misallocate Measurements Under Noise*](https://arxiv.org/abs/2610.25111) (arXiv:2610.25111, Oct 2026)
- Jalaian and Dasari, [*Your Research Loop Is Measuring Noise: Accept Rules for Autonomous Experimentation*](https://arxiv.org/abs/2612.15967) (arXiv:2612.15967, Dec 2026)
