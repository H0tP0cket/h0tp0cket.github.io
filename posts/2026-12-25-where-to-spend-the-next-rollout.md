---
title: "Where should an agent spend its next try?"
slug: "where-to-spend-the-next-rollout"
topic: "Inference · Learning theory"
preview: "budget"
subtitle: "Sometimes the best use of a spare attempt is to check an answer you already have. Sometimes it’s to start again."
summary: "Five projects on branching, retries, verification, sampling and RL. A correction recovered the expected update, but a simpler four-answer baseline still edged it out."
date: "2026-12-25"
---

Imagine I can afford eight answers to a question. I generate four and every one fails. Should I spend the rest of the budget here?

I keep running into versions of this problem. A trainer wants a useful update. A coding agent wants one passing patch. A sampler wants to return an answer from the right distribution. **The best use of the next try depends on what counts as success.**

## RolloutReplay · Can I stop after four?

For a group of eight, call the update I would have taken **U**. Suppose it treats the eight attempts symmetrically and gives zero when all the rewards tie. I pick four seeds uniformly at random in advance. If their rewards match, I skip the group. Otherwise I finish all eight.

That rule favors groups that are easy to tell apart. If seven answers fail and one succeeds, I only see the success in the first four half the time. So when I do see it, I double that group’s update.

<!-- chart:pilot -->

<details>
<summary>The correction, and why the order matters</summary>

Let G be the number of potential answers, m the pilot size, and nᵣ the number with reward r in the full group. C(n, m) counts subsets of size m. The chance that the pilot contains more than one reward is

<div class="credit-math"><i>q</i> = 1 − ∑ᵣ C(nᵣ, m) / C(G, m)</div>

When the group finishes, the update is U/q. Otherwise it’s zero. Conditional on a nonconstant group, the expected update is q × U/q = U. Constant groups already have zero update. I average over all assigned groups, including skipped ones. For a four-of-eight pilot the multiplier is at most two.

Taking the four fastest answers can break the argument. The uniform subset assumption matters. And preserving an expected update at fixed parameters says nothing by itself about variance, the path of an optimizer or elapsed time.

</details>

I tested the idea with a 577-parameter adapter on frozen SmolLM2-135M-Instruct features. It made four binary decisions per problem. I held the budget at 262,144 logical actions per run and evaluated on 1,024 disjoint comparisons. The simulator computed unused draws too, so the budget counts decisions rather than GPU seconds.

<!-- chart:budget -->

The corrected schedule gained 1.58 points over eight (95% paired interval +1.04 to +2.13). It trailed four by 0.48 points (−1.17 to +0.22). Raising the learning rate from 0.03 to 0.1 left four slightly ahead again. **I wouldn’t scale this recipe on the strength of beating eight.**

That differs from the [two-request coding shortcut](/notes/learning-from-failed-runs/). There the reward definition can guarantee a zero contribution from the follow-up. Here I’m making a bet on four unseen answers and correcting for how often the bet pays off.

## VerificationBudget · Which two answers should I check?

Suppose I can test two out of eight candidate programs. A perfect selector can only improve on the top two when both fail and a passing answer is still available.

<div class="credit-math"><i>Maximum gain</i> = P(top two fail and some other candidate passes)</div>

Across 20,104 archived pools, 8,412 mixed passes and failures. Of the 865 that met a low-error screen, **only one** gave even a perfect selector one percentage point of room over the top two. The screen uses known outcomes, so it can diagnose an experiment after the fact but can’t pick tomorrow’s tasks.

On the main R2E log, keeping the highest scorer and randomizing the backup scored 47.48% versus 48.28% for taking the top two. Changing how many to check mattered more. At a hypothetical equal cost per generation and verification, checking two of seven beat checking one of eight by **8.60 points**. Change the price and the choice can reverse.

## RetryChoice · Should I go back to a checkpoint?

After k failures, the problems still on my desk are a different mix from the ones I started with. Let Z be a problem’s chance of failing on the original route. Let Sⱼ be the chance that route j succeeds inside the remaining budget. With independent attempts conditional on the problem, I weight each problem by the chance it would have survived those k misses.

<div class="credit-math"><i>Success after k misses</i> = E[Zᵏ Sⱼ] / E[Zᵏ]</div>

That’s the comparison for one last try. A policy with several tries left also has to account for what each attempt costs and what it leaves behind.

In the original token-only comparison the router lost 2.30 points on Qwen3.5-9B. In a separate exploratory replay with a shared call deadline, I allowed fresh attempts until the budget got tight, then chose between another restart and a saved state.

| Shared deadline | Keep restarting | Fitted policy | Difference, points |
|---|---:|---:|---:|
| 9B, early | 36.88% | 37.63% | +0.75 |
| 9B, later | 42.83% | 44.10% | +1.28 |
| 27B, early | 35.44% | 35.61% | +0.17 |
| 27B, later | 38.10% | 38.38% | +0.28 |

Most of the 9B benefit came from the 150-call setting. Removing the failure count made little difference there. Both 27B intervals included zero. Restoring a cached prefix was free in this replay. I’d want a live measurement that charges for it.

## BranchSearch · How early should answers diverge?

If two histories have success probabilities p and q, trying each once beats randomly choosing one and duplicating it by **(p − q)² / 2** in the probability of at least one success, assuming independent attempts given the histories. The benefit disappears when they’re equally good. And reaching a different history can itself be expensive.

I also derived a lower bound on success for a branching schedule with reliable progress tests. It needs a known cost schedule, independent new draws and a guarantee that promising options remain reachable at each checkpoint. My replays only scored final answers, so they couldn’t validate that guarantee.

In a 101-problem replay, branching earlier improved selected-answer accuracy by 1.15 points with 8,320 reserved tokens. At 2,176 the sign reversed. A separate live Luna pilot changed the visible hints. Over 120 paired trials, the adaptive rule trailed the best fixed rule per budget by 2.5 points and cost about 15% more. I picked that comparator after seeing results, and the interval included zero. Finding one correct answer somewhere in the branches also leaves the problem of choosing it.

## ParticleBounds · How many paths do I have to keep alive?

A particle sampler keeps a population of partial answers, repeatedly copying promising ones and extending them. An early scoring mistake can wipe out a rare route before the final reward arrives. I studied the distribution of **one returned answer** after averaging over the sampler’s randomness.

My draft analysis of multinomial resampling suggests a worst-case width proportional to H² / log² H at fixed total variation error, where H is the number of steps. With exact values for partial answers the corresponding width is linear in H. The first result assumes bounded proposal coverage ratios and a bounded chi-squared discrepancy between the target and approximate prefix distributions.

The hard examples have rare rewards. The argument still needs independent mathematical review. Saved model outputs can measure how a final choice changes, but they can’t tell me which paths would have survived repeated resampling. I don’t have evidence for that scaling law in real training.

## The test I care about

I’d start with the cheapest strong baseline, record exactly which samples changed a decision, and charge for both generation and checking. Then I’d compare success on new problems at equal elapsed time. A nicer estimator, a better replay score and a faster learner are three different outcomes.
