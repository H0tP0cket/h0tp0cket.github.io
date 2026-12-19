---
title: "witness: training a 20b model to write regression tests"
slug: "witness-20b-regression-tests"
subtitle: "Fine-tuning GPT-OSS-20B with offline GRPO to draft executable Python regression tests in 33 minutes on one H200."
summary: "I fine-tuned GPT-OSS-20B with Halo offline GRPO on 170 balanced groups (33 minutes on one H200) to write standalone pytest regression tests. On 80 held-out working patches from 75 unseen Python repos, Witness confirmed 46/80 tests vs 36/80 for Base (+12.5 pp) using 24.6% fewer output tokens (1.70x efficiency), while ablations map where single-stage RL plateaus."
date: "2026-12-14"
updated: "2026-12-17"
og_image: "/assets/img/post4/fig1_witness_heldout.png"
thumb: "/assets/img/post4/fig1_witness_heldout.png"
code_url: "https://github.com/H0tP0cket/halo/tree/release-1213/competition/verifier/release"
---

I fine-tuned OpenAI's GPT-OSS-20B (`unsloth/gpt-oss-20b-BF16`) with White Circle's Halo offline GRPO to write executable Python regression tests for proposed bug fixes. Given a real GitHub issue, relevant repository files, and a candidate patch, the model generates a standalone `pytest` test that should fail on the buggy repository and pass once the bug is fixed. Training ran for 84 optimizer steps and 32 minutes 51 seconds on a single H200 using attention-only LoRA (rank 64, alpha 128) on 170 balanced groups (665 completions across 115 repositories). You can inspect live examples in the [interactive Space](https://huggingface.co/spaces/sidsri06/patch-replay), download the [model weights](https://huggingface.co/sidsri06/halo-patch-replay-20b) and [evaluation dataset](https://huggingface.co/datasets/sidsri06/halo-patch-replay-eval), or review the [release code](https://github.com/H0tP0cket/halo/tree/release-1213/competition/verifier/release).

On 80 sealed held-out working patches from 75 unseen Python repositories (`Test80`; up to 3 attempts, stopping at the first test that passes sandbox checks before and after the candidate patch), Witness produced 46/80 (57.5%) confirmed regression tests versus 36/80 (45.0%) for Base (+12.5 percentage points, 95% CI [+5.0, +21.3]). It also used 24.6% fewer output tokens (311k vs 413k), a 1.70x gain in confirmed tests per million output tokens (1.84x and 44/80 vs 32/80 with a White Circle quality screen). Across all 6 permutations of seeds 42, 43, and 44, Witness in 2 tries (40 to 44 confirmed tests) beat Base in 3 tries (36 to 37).

## Why base tests fail quietly

When a developer or coding agent proposes a bug fix, someone still has to write a test proving the bug existed and stays fixed. Base GPT-OSS-20B struggles to do this reliably in one pass: on held-out Python issues, it ran out of its 3,072-token budget on 32.1% of attempts, fell into repetition loops on 7.1%, or wrote brittle tests that mocked out the function under test or broke on valid implementations.

Running a generated test only against the buggy repository misses those errors. Take a real archived issue from validation (`lepture/python-livereload #198`), where deleting a watched file left browsers serving stale content. Both Base and Witness wrote tests that failed on the unpatched repository. Running them against the fix showed why pre-patch failure is not enough: Base created the file before starting the watcher and crashed checking for a creation event before ever deleting anything, whereas Witness started watching first, created the file, deleted it, and passed cleanly on both the candidate and maintainer fixes.

A test can also fail before a patch and pass afterward while still missing an incomplete fix. On `duosecurity/duo_client_python #86`, an agent added pagination to `get_group_users` only when `limit=None` was passed explicitly, breaking the default call `get_group_users(id)`. Base passed `limit=None` explicitly and let the broken patch pass, while Witness called `get_group_users(id)` and exposed the missing user. Witness makes real mistakes of its own too: on `redis/redis-py #2583`, Base caught the defect while Witness asserted the exact exception the patch was supposed to remove.

## Held-out results and efficiency

To evaluate the practical developer workflow without touching ground truth during selection, I ran each generated test in a sandbox before and after the candidate patch, skipped truncated outputs, abstentions, and static anti-hack failures, and stopped at the first test that failed pre-patch and passed post-patch. Every output token up to the stopping point was counted, and only after locking the chosen test was it checked against the hidden maintainer fix with zero retries. On the 150-repository validation panel (`Val150`) used to pick checkpoints, Witness reached 103/150 confirmed tests versus Base's 78/150 (1.98x output-token efficiency). Freezing the model and applying that exact rule to the 80 held-out `Test80` working patches confirmed the gain: out of 40 tests Base stopped on, 4 failed the hidden maintainer check, whereas out of 48 Witness stopped on, only 2 failed.

<figure>
  <img src="/assets/img/post4/fig1_witness_heldout.svg" alt="Two-panel chart on 80 sealed held-out working patches across 75 unseen Python repositories. Left shows confirmed regression tests across 1, 2, and 3 tries: Base rises from 23/80 (28.8%) to 34/80 (42.5%) to 36/80 (45.0%), while Witness rises from 34/80 (42.5%) to 43/80 (53.8%) to 46/80 (57.5%, +12.5 pp, 95% CI [+5.0, +21.3]), beating Base in 2 tries across all 6/6 seed orderings. Right shows confirmed tests per million output tokens: Base 87.1 vs Witness 147.7 (1.70x unfiltered) and Base 73.8 vs Witness 136.0 (1.84x with White Circle screen)." />
  <figcaption><strong>Figure 1.</strong> Sealed held-out workflow on 80 working patches from 75 unseen repositories (seeds 42, 43, 44; stop on first test failing pre-patch and passing post-patch, then verify once against the hidden maintainer fix). Left: Witness raises confirmed regression tests at every budget (34 vs 23 at k=1, 43 vs 34 at k=2, 46 vs 36 at k=3, +12.5 pp) and beats Base's 3-try score in 2 tries across all 6/6 seed permutations. Right: Witness spends 24.6% fewer output tokens (311k vs 413k), yielding 1.70x output-token efficiency unfiltered (1.44x total tokens including input) and 1.84x with a White Circle quality screen (44/80 vs 32/80).</figcaption>
</figure>

The full paired `Test80` benchmark tests every issue on both a working patch and an incomplete broken patch in separate unlabeled prompts across 3 seeds (480 attempts per model; medium reasoning, temperature 0.6, top-p 0.95, 3,072-token cap). Its main metric, Exact, requires a generated test to fail on the original repository, pass on the hidden maintainer fix, and match the candidate patch (pass if working, fail if broken), counting truncations and timeouts as zero. Held-out Exact rose from 20.8% (100/480) to 26.5% (127/480, +5.6 pp, 95% repo-clustered CI [+2.3, +8.9]), beating Base on all 3 seeds, with working-patch verification climbing from 31.7% to 40.8% (+9.2 pp).

Completion quality improved alongside accuracy: finish rate rose from 67.1% to 83.8%, repetition loops fell from 7.1% to 1.3%, and mean output tokens dropped 17.4% (2,215 to 1,829). Even on the 299 prompt-seed pairs where both models finished without truncating, Witness gained +7 net wins. General reasoning stayed flat on 500 greedy GSM8K and ARC-Challenge questions (Base 94.4% vs Witness 94.6%).

## A targeted GRPO recipe

Plain binary GRPO throws away the cleanest supervision signal in this task: it assigns the same -1 penalty to a truncated repetition loop and to a clean bug-reproducing test that narrowly missed an edge case like `duo_client_python #86`. I wanted the gradient to separate the assertion that caught the subtle defect from the valid test that missed it.

Starting from Base rollouts across 599 training issue pairs (archived real Python issues and agent patches from Scale-SWE, SWE-rebench, Open-SWE-Traces, and SWE-Zero), I filtered out quarantined, off-manifest, and infrastructure-error rows along with 112 apparent wins flagged by White Circle test-integrity policies. That left 7,197 graded completions across 1,277 prompts. Because GRPO subtracts the within-group mean reward, the 940 all-fail prompts and 42 all-pass prompts carry zero advantage. From the remaining mixed groups, I built a 50/50 balanced single-stage dataset of 170 groups (85 broken, 85 clean; 665 completions across 115 repositories), holding 20 mixed groups for internal validation.

Only 23 of the 85 broken groups contained both a genuine bug catch and a valid miss. Inside those 23 pure-contrast groups, I applied two narrow edits on top of Halo offline GRPO (learning rate `1e-5`, KL `0.04`, group-aware sampler keeping 168/170 groups together inside single optimizer updates):

- **Zero-sum catch-vs-miss bonus.** After standard within-group normalization, half the positive advantage mass shifted onto genuine catches and the exact same total was subtracted from valid misses, with a 0.9356 global scale keeping total mean absolute advantage unchanged.
- **3x final-channel token weighting.** Because reasoning traces average roughly 1,500 tokens while the decisive Python assertion is around 100 tokens, I kept reasoning tokens in the loss to preserve completion quality while tripling policy and KL weights on the final answer channel strictly inside those 23 groups.

Filtering out the 112 flagged training wins before GRPO grouping also transferred to unseen repositories. I calibrated four White Circle integrity policies on 50 labeled cases (20/20 legitimate tests preserved, 9/10 violations caught) and then ran a Clean-Spec audit seeing only the issue text and generated test code, with zero access to candidate diffs or maintainer fixes. Integrity violations dropped 29.6% relative on Val150 (19.4% to 13.6%, McNemar `p = 0.0011`) and 31.9% relative on sealed Test80 (16.8% to 11.5%, `p = 0.0115`), cutting private-internals inspection flags from 12 down to 4. Using that same checker as a zero-label runtime guardrail (resampling once from the next recorded seed whenever a test was flagged) lifted held-out Exact from 26.5% to 27.3% (26.9% in reverse seed order) and cut maintainer-fix false alarms from 29.6% to 27.5% without losing a single bug catch.

## What failed and honest limits

I ran controlled ablations on the separate 150-repository validation panel (`Val150`, 900 attempts per model, zero repo overlap with training or Test80) to see what drove the gains and where this single-stage recipe hits a wall. Every checkpoint selection decision happened on `Val150` before touching sealed Test80.

<figure>
  <img src="/assets/img/post4/fig2_witness_ablations.svg" alt="Two-panel chart. Left shows the Val150 900-attempt ablation ladder comparing Base plus 5-point checklist (22.0% on seed 42), Base (25.1% Exact), Native SFT (25.1% Exact, clean rejections jumping to 33.6%), binary GRPO (30.0%), broader 3x weighting on 106 groups (31.0%), standard Halo GRPO (33.2%), grouped + 3x on 23 groups (34.7%), Witness (34.6%), and second-round RL (34.9% while losing 5 broken catches). Right shows sealed Test80 per-attempt metrics: finish rate 67.1% to 83.8%, working-patch verification 31.7% to 40.8%, Exact 20.8% to 26.5%, broken catch 10.0% to 12.1% (CI crosses zero), and White Circle integrity violations dropping from 16.8% to 11.5% (p = 0.0115)." />
  <figcaption><strong>Figure 2.</strong> Left: Val150 ablation ladder (150 unseen repos, 900 attempts/model; 5-point prompt checklist on seed 42, n = 300). Native SFT tied Base on Exact (25.1%) while raising false rejections to 33.6%; expanding 3x final-channel weighting from 23 pure-contrast groups to 106 groups dropped Exact by 3.6 pp (31.0%); second-round RL from 4,748 fresh rollouts moved Exact only from 311 to 314 while losing 5 broken catches. Right: sealed Test80 per-attempt breakdown (480 attempts/model) showing reliable gains on finish rate (+16.7 pp), working patches (+9.2 pp), Exact (+5.6 pp), and White Circle integrity violations (16.8% to 11.5%, <code>p = 0.0115</code>), alongside an inconclusive +2.1 pp move on broken-patch catches.</figcaption>
</figure>

Five plausible extensions failed under controlled validation tests:

- **Prompt engineering failed.** Adding a detailed 5-point verification checklist to Base on Val150 seed 42 nudged Exact from 62/300 (20.7%) to 66/300 (22.0%), truncated 38.3% of attempts, and dropped catches from 17 to 15, compared to unprompted Witness at 105/300 (35.0%) and 12.7% truncations.
- **Supervised fine-tuning over-rejected.** Native SFT on Base successes tied Base on Val150 Exact (25.1%) while pushing false rejections of working patches from 21.8% up to 33.6%.
- **Broadening 3x weighting hurt.** Extending 3x final-channel weighting from the 23 pure-contrast groups to all 106 clean and pure groups lowered Val150 Exact by 3.6 percentage points (279/900, 95% CI [-6.6, -0.6]).
- **Second-round on-policy RL hit a trade-off ceiling.** Sampling 4,748 fresh Witness rollouts for a second RL stage moved Val150 Exact from 311 to 314 (+8 clean wins) while losing 5 broken catches and worsening false rejections (98 to 104). Mining 902 draws on 140 valid-miss tasks yielded only 9 catches (1.0%), and 12 micro-GRPO updates gained 25 catches while losing 30 existing ones.
- **Hint distillation collapsed late.** Under Halo's Self-Distillation Policy Gradient (SDPG), where a teacher sees a hint and the student does not, seed-42 catches peaked at 27/150 at step 6 before collapsing to 14/150 at step 12, and chaining SDPG after RL dropped 3-seed Exact from 313 to 290/900.

One selection caveat belongs in the open too: the step-60 grouped + 3x checkpoint slightly edged step-84 Witness on raw Val150 totals (312 vs 311 Exact, 74 vs 73 catches, 92 vs 98 rejections, inside sampling noise). I selected Witness because it caught bugs on 11 distinct hard OpenHands issues versus 8 for the step-60 checkpoint (17 vs 12 catches) without relying on early-stopping selection, which means the advantage bonus and step count (84 vs 60) cannot be cleanly separated from each other.

Most importantly, Witness is a regression-test drafter for human-reviewed patches, not an autonomous PR approver. On sealed broken patches, Witness wrote more valid bug-reproducing tests (82 vs 61) and caught more defects (29 vs 24, +2.1 pp), yet the confidence interval crossed zero ([-0.4, +4.8]) and catch rate among valid broken tests dipped from 39.3% to 35.4%. Replaying the same 3-try workflow on the 80 held-out broken patches caught 13 bugs first (vs Base's 11), while 39 broken patches passed a generated test before any catch (vs Base's 33), and pairwise ranking by passing-test count tied at 55.0% versus 55.0%. Moving beyond regression-test drafting into reliable bug catching will likely require multi-turn sandbox execution feedback or stronger exploration rather than another single-turn offline GRPO pass.

<details>
  <summary>Sealed Test80 and Val150 tables + GPU-free replay</summary>

### Sealed Test80 working-patch workflow (80 issues, 75 repos, seeds 42 -> 43 -> 44)

| Metric | Base | Witness | Change (95% CI) |
| --- | --- | --- | --- |
| Confirmed tests, up to 1 try | `23/80` (`28.8%`) | `34/80` (`42.5%`) | `+13.8 pp` (`1.78x` out-tok eff.) |
| Confirmed tests, up to 2 tries | `34/80` (`42.5%`) | `43/80` (`53.8%`) | `+11.3 pp` (`1.61x` out-tok eff.) |
| Confirmed tests, up to 3 tries | `36/80` (`45.0%`) | `46/80` (`57.5%`) | `+12.5 pp` (`[+5.0, +21.3]`) |
| Output tokens used (up to 3 tries) | `413,236` | `311,497` | `-24.6%` |
| Confirmed tests per 1M output tokens | `87.1` | `147.7` | `1.70x` (`[1.37x, 2.16x]`) |
| Confirmed tests per 1M total tokens | `10.68` | `15.39` | `1.44x` (`[1.18x, 1.80x]`) |
| Confirmed tests, 3 tries + WC screen | `32/80` (`40.0%`) | `44/80` (`55.0%`) | `+15.0 pp` (`1.84x` out-tok eff.) |

### Sealed Test80 paired benchmark (480 attempts per model)

| Metric | Base | Witness | Change (95% repo-clustered CI) |
| --- | --- | --- | --- |
| Exact (all 3 seeds) | `100/480` (`20.83%`) | `127/480` (`26.46%`) | `+5.63 pp` (`[+2.32, +8.89]`) |
| Working patch verified | `76/240` (`31.67%`) | `98/240` (`40.83%`) | `+9.16 pp` (`[+3.33, +15.04]`) |
| Broken patch caught | `24/240` (`10.00%`) | `29/240` (`12.08%`) | `+2.08 pp` (`[-0.42, +4.82]`) |
| Finished without truncation | `322/480` (`67.08%`) | `402/480` (`83.75%`) | `+16.67 pp` (`[+12.03, +21.71]`) |
| Repetition loops (lower better) | `34/480` (`7.08%`) | `6/480` (`1.25%`) | `-5.83 pp` (`[-8.64, -3.24]`) |
| Mean output tokens per attempt | `2,215` | `1,829` | `-17.4%` |
| Wrongly rejected working patch | `60/240` (`25.00%`) | `62/240` (`25.83%`) | `+0.83 pp` |
| Clean-Spec WC violations (lower better) | `48/285` (`16.84%`) | `39/340` (`11.47%`) | `-31.9%` rel (McNemar `p = 0.0115`) |

### Val150 ablation ladder (150 unseen repos, 900 attempts per model)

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

Every workflow count, confirmation rate, output-token total, and seed permutation above can be replayed without a GPU by running `workflow.py` on `test80_paired_official.json` from the [interactive Space](https://huggingface.co/spaces/sidsri06/patch-replay) and [release code](https://github.com/H0tP0cket/halo/tree/release-1213/competition/verifier/release). Full training (`train.py`) and paired evaluation (`eval.py` against `sidsri06/halo-patch-replay-20b` and `sidsri06/halo-patch-replay-eval`) run on a single H200 inside the `public.ecr.aws/whitecircle/halo:hopper-1.3.0` container.

</details>
