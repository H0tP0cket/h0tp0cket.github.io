---
title: "Why retesting a win hurt in replay and helped in live search"
slug: "offline-replays-reverse-live-agent-fixes"
topic: "Search · Measurement"
preview: "search"
subtitle: "I gave an agent 24 evaluations. Replaying its old edits and letting it make new ones gave opposite answers."
summary: "Retesting cost 1.1 points in frozen replay and gained 5.5 in live search. One task drove most of that reversal."
date: "2026-12-17"
updated: "2026-12-25"
og_image: "/assets/img/post5/fig1_offline_vs_live_reversal.png"
---

Your latest edit makes a program 2% faster. The benchmark itself sometimes moves by more than that. Do you keep the edit, spend two evaluations timing both versions again, or use those slots to try something else?

I tried two rules. **Greedy** keeps the edit if its measured score beats the current file. **Retesting** checks both files again after an apparent win. Both had the same 24 evaluations.

<!-- chart:search -->

I first replayed 12 recorded greedy runs. Retesting got to choose among the proposals already on tape. It couldn’t change which ones came next. Spending evaluations on repeats meant it saw fewer edits.

Then I ran the experiment live. A rejected edit changed the file the agent saw and sometimes the next thing it tried. That’s the part a frozen replay can’t show.

<!-- chart:slots -->

## Did it find better code or just keep better code?

I ran Muse Ember 1.1 on four tasks with three seeds per task in each of four conditions, 48 runs in total. I normalized the starting checkpoint to 0 and a strong reference to 100. The agent saw the noisy score in the noisy conditions. I kept the underlying scores for evaluation.

<div class="credit-math"><i>Final score</i> = best score discovered − loss from picking the wrong file</div>

<!-- chart:discovery -->

Live retesting spent 8.2 slots on repeat measurements and tried only 15.8 proposals on average. Yet the best code it found scored **4.3 points higher** than greedy’s best. It also gave up 1.2 fewer points when choosing the final file. Together those account for the 5.5-point difference.

Those are comparisons between runs. I can’t take the edits a single agent made and know what it would have written if it had kept a different file.

## What the controls changed

| Feedback and selection | Best seen | Final score |
|---|---:|---:|
| True scores for both | 46.9 | 46.9 |
| Noisy scores for both | 38.1 | 34.8 |
| Noisy scores with retesting | 42.4 | 40.3 |
| Noisy feedback, keep the true best | 43.3 | 43.3 |

The last row used information hidden from the agent. Even perfect selection didn’t recover the clean run’s score. Cutting the clean runs down to the same number of proposals as retesting brought their best score down to 42.8. The files and histories still differed, so that comparison can’t tell me how much noise changed the reasoning.

**One task did most of the work.** VLIW stock gained 19.4 points. The other three gained between 0.1 and 1.6. The exploratory 95% interval across four tasks ran from −9.3 to +20.3 points, and two tasks share the VLIW family.

<details>
<summary>What happened with actual repeated H100 timings?</summary>

I checked two subsets of an archive of 1,520,771 submitted attempts. Here I measured how far the final file fell short of the best candidate in a fixed window. Lower is better.

Across 438 histories with repeated H100 kernel timings, retesting lost 7.01% versus 1.01% for greedy. Of the 7.01%, 6.19 points came from giving up 5.8 proposal slots. I changed which candidates got a second look.

| What I timed again | Measurements | Mean shortfall |
|---|---:|---:|
| Nothing | 24 | 1.01% |
| Top two | 24 | 2.87% |
| Each apparent win against the incumbent | 24 | 7.01% |
| Every proposal | 24 | 13.37% |
| Top two with two extra measurements | 26 | 0.92% |

Giving the finalists two extra slots helped slightly, mostly on one kernel family. In practice, timing an existing file again may be far cheaper than asking an agent for a new one.

Across a separate 1,215 histories with simulated Gaussian noise, retesting lost 1.945 noise standard deviations versus 0.260 for greedy. These are both frozen comparisons. Neither measures how an agent adapts to a new decision.

</details>

## What I’d test next

I’d take a checkpoint where the two rules disagree, clone it, and let the same agent work from each file with equal remaining time. I’d log every proposal, including rejected ones. That would separate the immediate benefit of keeping a better file from the downstream benefit of giving the agent a better place to start.

That distinction also matters when [reusing later code to grade an earlier decision](/notes/learning-from-failed-runs/). Replay is useful for checking the cost of a rule. I’d still want the agent to respond to it before claiming it learns more.
