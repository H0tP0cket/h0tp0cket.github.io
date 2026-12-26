---
title: "How I trained Witness to write regression tests"
slug: "witness-20b-regression-tests"
topic: "Verification · RL"
highlight: 1
preview: "witness"
subtitle: "What would convince you that a proposed fix actually fixed the bug?"
summary: "On 80 held-out working patches, Witness wrote 46 confirmed tests versus 36 for the base model. It used 24.6% fewer output tokens. Catching incomplete fixes was harder."
date: "2026-12-14"
updated: "2026-12-25"
og_image: "/assets/img/post4/fig1_witness_heldout.png"
thumb: "/assets/img/post4/fig1_witness_heldout.png"
code_url: "https://github.com/H0tP0cket/halo/tree/release-1213/competition/verifier/release"
---

A bug in a Python client meant that listing a group’s users could silently drop some of them. A proposed fix worked if you called `get_group_users(id, limit=None)`. Call it the normal way, `get_group_users(id)`, and you still lost a user.

The base model wrote the first call. Witness wrote the second. **One argument was the difference between approving the patch and catching the bug.**

That example came from validation. On a different issue in redis-py, the base model caught the bug and Witness expected the very exception the patch was supposed to remove. I wanted to know which result I could count on.

## How often do I get a useful test?

I gave GPT-OSS-20B and my fine-tuned version, Witness, the issue, relevant files and a candidate fix. Each could try up to three times. I stopped at the first test that failed on the original code and passed on the candidate. Only then did I run it once against the hidden maintainer fix. A confirmed test had to pass there too.

<!-- chart:witness -->

These 80 working patches came from 75 unseen repositories. Witness improved from **45.0% to 57.5%**, a gain of 12.5 percentage points (95% interval +5.0 to +21.3). Four of the base model’s 40 selected tests failed the hidden check. For Witness it was two of 48.

I counted every output token through the stopping point, including wasted attempts. Witness used about 311,000 versus 413,000. That works out to 147.7 versus 87.1 confirmed tests per million output tokens, **1.70× as many**. With input tokens included the ratio was 1.44×. Across all six orders of the three seeds, Witness in two tries beat Base in three.

You can inspect live examples in the [interactive Space](https://huggingface.co/spaces/sidsri06/patch-replay), download the [model weights](https://huggingface.co/sidsri06/halo-patch-replay-20b) and [evaluation dataset](https://huggingface.co/datasets/sidsri06/halo-patch-replay-eval), or review the [release code](https://github.com/H0tP0cket/halo/tree/release-1213/competition/verifier/release).

## What did I actually change in training?

I started with White Circle’s Halo implementation of offline GRPO. It compares several answers to the same prompt, then gives more weight to the ones that scored above the group average.

A test that never runs and a test that reproduces the bug but misses one edge case can both get a zero. I especially wanted groups where the model already knew how to write a valid test and needed to learn **which behavior to check**.

I trained on 665 completions in 170 balanced groups across 115 repos. Only 23 of the 85 groups with broken patches contained both a real catch and a valid miss. I changed the update in those 23 groups.

<p class="credit-math">I gave more weight to tests that caught the bug and less to tests that ran but missed it.</p>

I shifted half the group’s positive advantage mass toward catches and subtracted the same total from valid misses. The bonus sums to zero. I then rescaled the batch to preserve mean absolute advantage. I also tripled the weight on the final answer tokens for both the policy loss and the penalty for drifting from the base model. A hundred tokens of Python can carry the decision after 1,500 tokens of reasoning.

The run used attention-only LoRA, rank 64 and alpha 128, a learning rate of 0.00001 and a KL coefficient of 0.04. It took 84 updates and 32 minutes 51 seconds on one H200.

## Which parts earned their keep?

I used a separate 150-repo validation set to compare recipes. Each issue had a working and a broken patch, each sampled three times. An **Exact** result must fail on the original, pass on the maintainer fix and classify the candidate correctly. Missing and truncated attempts count as failures.

<!-- chart:recipe -->

Supervised fine-tuning on successes tied the base model on Exact and raised false rejections from 21.8% to 33.6%. Applying the extra weight broadly to 106 groups also hurt. Standard GRPO got close to the best recipe.

The step-60 checkpoint with targeted weighting scored 312/900 versus 311/900 for Witness. I chose Witness because it caught defects on 11 distinct hard OpenHands issues versus eight. Step count changed along with the bonus. **I can’t isolate a gain from the bonus itself.**

<details>
<summary>More RL, distillation and the full validation comparison</summary>

| Model / Ablation | Exact (/900) | Broken Catch (/450) | Clean Reject (/450) | Finish Rate |
| --- | --- | --- | --- | --- |
| Base (GPT-OSS-20B) | `226` (`25.11%`) | `64` (`14.22%`) | `98` (`21.78%`) | `67.3%` |
| Native SFT (Base successes) | `226` (`25.11%`) | `59` (`13.11%`) | `151` (`33.56%`) | `82.7%` |
| Binary GRPO pilot | `270` (`30.00%`) | `66` (`14.67%`) | `93` (`20.67%`) | `81.9%` |
| Standard Halo GRPO | `299` (`33.22%`) | `63` (`14.00%`) | `110` (`24.44%`) | `89.4%` |
| Broader 3x final weight (106 groups) | `279` (`31.00%`) | `63` (`14.00%`) | `108` (`24.00%`) | `80.8%` |
| Grouped + 3x final weight (step 60) | `312` (`34.67%`) | `74` (`16.44%`) | `92` (`20.44%`) | `85.7%` |
| Witness (step 84, + catch-vs-miss bonus) | `311` (`34.56%`) | `73` (`16.22%`) | `98` (`21.78%`) | `85.0%` |
| Second-round RL from Witness (step 51) | `314` (`34.89%`) | `68` (`15.11%`) | `104` (`23.11%`) | `88.3%` |
| 12 micro-GRPO updates from Witness | `307` (`34.11%`) | `68` (`15.11%`) | `102` (`22.67%`) | `86.2%` |

A second round with 4,748 fresh rollouts traded five catches for more wins on working patches. Mining another 902 attempts on 140 hard tasks turned up just nine catches. Training on those examples for 12 more updates didn’t fix the shortage.

I also tried teaching a student from a model that could see a hint. On seed 42, catches peaked at 27/150 after six updates and fell to 14/150 by update 12. Adding that distillation stage after RL took three-seed Exact from 313 to 290 out of 900 in its own comparison.

</details>

## Would I let it approve a pull request?

No. The held-out paired test used 480 attempts per model, including broken patches. Most of the gain came from working ones.

| Outcome | Base | Witness | Difference in points, 95% interval |
|---|---:|---:|---:|
| Exact | 100/480 | 127/480 | +5.63 [2.32, 8.89] |
| Verified a working patch | 76/240 | 98/240 | +9.16 [3.33, 15.04] |
| Caught an incomplete fix | 24/240 | 29/240 | +2.08 [−0.42, 4.82] |

The intervals account for reviews from the same repo. On broken patches, the three-try workflow let **39 of 80** pass a generated test before any catch. Ranking the two patches by passing-test count tied at 55% for both models.

<details>
<summary>Did it just finish more often?</summary>

Completion rose from 67.1% to 83.8%. Repetition loops fell from 7.1% to 1.3%. On the 299 prompt and seed pairs where both models finished, Witness still had seven more Exact wins. That subset depends on both outputs, so I use it only as a diagnostic.

An integrity checker reading the issue and generated test flagged 48/285 base tests versus 39/340 Witness tests. In a replay, resampling flagged answers once lifted Witness Exact from 26.5% to 27.3%, or 26.9% in reverse seed order. That changes the inference budget.

</details>

I’d use Witness to draft a test that a developer can inspect. Next I’d give it sandbox feedback, then ask it to find a case where two plausible fixes behave differently. The hard part is finding enough examples like that missing argument.
