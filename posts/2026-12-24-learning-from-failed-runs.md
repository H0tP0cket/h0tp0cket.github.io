---
title: "Can we teach coding agents to write code we can build on?"
slug: "learning-from-failed-runs"
topic: "Multi-step RL"
highlight: 2
preview: "alignment"
subtitle: "Six attempts at a billing app. All six failed. Between them, the agent had written every line it needed."
summary: "Reusing later code gave better grades for roughly half the tokens on synthetic projects. Training with those grades lost by 2.98 points on a follow-up check."
date: "2026-12-24"
updated: "2026-12-25"
og_image: "/assets/img/delayed-credit/01-grading.png"
---

Ever merged a PR that passed every test, then spent the next five PRs working around it?

I kept thinking about the reverse. What if the first change was good, but the agent messed up five steps later? If I give the whole run a zero, how does it learn which part to keep?

My idea was to hold the later code fixed and change just the first piece. That gave me a much better way to grade an early decision in a controlled setting. **Training with those grades was a different story.**

<figure>
  <video controls playsinline muted preload="metadata" width="1280" height="720" style="display:block;width:100%;height:auto" poster="/assets/img/delayed-credit/replay-poster.png" src="/assets/img/delayed-credit/reusing-later-code.mp4" aria-label="Six runs form 36 combinations of first changes and later code. The animation shows the grading comparison and separate training result.">
    <a href="/assets/img/delayed-credit/reusing-later-code.mp4">Watch the 25-second animation</a>
  </video>
  <figcaption>Each row keeps the first change fixed. Each column keeps the five later modules fixed. An orange check means all six requests passed. The 36 combinations reuse six saved runs from one synthetic project.</figcaption>
</figure>

## Two failed runs contained a working app

In one synthetic Python project I asked gpt-oss-20B to build a small subscription billing app, one request at a time. First, calculate a charge. Then add a ledger, a CSV importer, mid-month seat changes, statements and finally collections.

Look at runs A and B. Both passed the first request. Both failed on collections. B also failed to import the CSV.

I took the code that calculates charges from A and dropped it into B. I left B’s other five modules alone. **Everything passed.** Even the importer and collections code I’d just watched fail.

Grading the first request alone gives A and B a tie. Grading only whether the whole app works gives them another tie. Holding the later code fixed finally gives me a reason to prefer A in this case.

## Six runs, 36 combinations

Each run gave me a beginning and an ending. By “ending” I mean all five changes that came after the first one. I can try each of six beginnings with each of six endings. That’s six original runs and **30 new combinations without another model call**. I still have to run the tests.

In the billing example, none of the first six runs worked on its own. Exactly one of the 36 combinations passed. Try switching to the fleet project from the video. There, the first change from A failed in its own run but worked with four other endings.

<figure>
  <div id="credit-replay" hidden>
    <div class="r-controls" role="group" aria-label="Choose a project"><button type="button">Billing</button><button type="button">Fleet dispatch</button></div>
    <div class="r-main">
      <div class="r-grid" role="group" aria-label="Select a first change and a set of later changes"></div>
      <div aria-live="polite" aria-atomic="true"><output><span></span><b></b><small></small></output><div class="r-count"></div></div>
    </div>
    <script type="application/json">[[[4.29193,5.68559,3.383515,3.48193,3.48193,4.29193],[3.653515,3.75193,3.383515,3.383515,3.383515,3.653515],[3.653515,3.75193,3.383515,3.383515,3.383515,3.653515],[3.653515,3.75193,3.383515,3.383515,3.383515,3.653515],[3.653515,3.75193,3.383515,3.383515,3.383515,3.653515],[3.653515,3.75193,3.383515,3.383515,3.383515,3.653515]],[[3.646765,5.68559,5.68559,5.68559,5.68559,2.19085],[2.020765,2.22853,2.22853,2.22853,2.22853,1.65085],[3.646765,5.68559,5.68559,5.68559,5.68559,2.19085],[3.646765,5.68559,5.68559,5.68559,5.68559,2.19085],[3.646765,5.68559,5.68559,5.68559,5.68559,2.19085],[3.646765,5.68559,5.68559,5.68559,5.68559,2.19085]]]</script>
  </div>
  <script defer src="/assets/delayed-credit/replay.js"></script>
  <figcaption>Pick a square to see the saved result. The diagonal shows the original runs. A check means all six requests passed. Both examples come from gpt-oss-20B. I picked them after seeing the results.</figcaption>
</figure>

## What does sharing an ending tell us?

In my baseline, the agent generates several complete attempts. I use each run’s score to reinforce or discourage the first change. The problem is that a good start can get unlucky five requests later.

<figure>
<div class="credit-methods">
<div><div><b>Run today’s tests</b><small>A and B both pass. The first request gives them the same grade.</small></div><svg viewBox="0 0 310 90" aria-hidden="true"><circle cx="25" cy="23" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="28" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">A</text><path d="M41 23 H121" stroke="#919390" stroke-width="1.5"/><text x="192" y="28" font-family="Menlo,monospace" font-size="18" text-anchor="middle" fill="#9e340e">✓ passes</text><circle cx="25" cy="67" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="72" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">B</text><path d="M41 67 H121" stroke="#919390" stroke-width="1.5"/><text x="192" y="72" font-family="Menlo,monospace" font-size="18" text-anchor="middle" fill="#9e340e">✓ passes</text></svg></div>
<div><div><b>Score each run on its own</b><small>A gets credit for what happened after A. B gets credit for what happened after B.</small></div><svg viewBox="0 0 310 90" aria-hidden="true"><circle cx="25" cy="23" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="28" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">A</text><path d="M41 23 H80" stroke="#939693" stroke-width="1.5"/><rect x="80" y="7" width="196" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="none"/><text x="178" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">Ending A</text><circle cx="25" cy="67" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="72" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">B</text><path d="M41 67 H80" stroke="#939693" stroke-width="1.5"/><rect x="80" y="51" width="196" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="none"/><text x="178" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">Ending B</text></svg></div>
<div><div><b>Ask for fresh attempts</b><small>Have the model finish each start several times. Average the scores for each start.</small></div><svg viewBox="0 0 310 90" aria-hidden="true"><circle cx="25" cy="23" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="28" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">A</text><path d="M41 23 H67" stroke="#939693" stroke-width="1.5"/><text x="182" y="28" text-anchor="middle" fill="#535353">+</text><rect x="67" y="7" width="102" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="4 3"/><text x="118" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">new 1</text><rect x="196" y="7" width="102" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="4 3"/><text x="247" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">new 2</text><circle cx="25" cy="67" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="72" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">B</text><path d="M41 67 H67" stroke="#939693" stroke-width="1.5"/><text x="182" y="72" text-anchor="middle" fill="#535353">+</text><rect x="67" y="51" width="102" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="4 3"/><text x="118" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">new 3</text><rect x="196" y="51" width="102" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="4 3"/><text x="247" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">new 4</text></svg></div>
<div><div><b>Replay the same later code</b><small>Try A and B with the exact same endings from C and D. Rerun the tests.</small></div><svg viewBox="0 0 310 90" aria-hidden="true"><circle cx="25" cy="23" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="28" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">A</text><path d="M41 23 H67" stroke="#939693" stroke-width="1.5"/><text x="182" y="28" text-anchor="middle" fill="#535353">+</text><rect x="67" y="7" width="102" height="32" fill="#ffebe0" stroke="#e3490d" stroke-dasharray="none"/><text x="118" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#9e340e">Ending C</text><rect x="196" y="7" width="102" height="32" fill="#ffebe0" stroke="#e3490d" stroke-dasharray="none"/><text x="247" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#9e340e">Ending D</text><circle cx="25" cy="67" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="72" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">B</text><path d="M41 67 H67" stroke="#939693" stroke-width="1.5"/><text x="182" y="72" text-anchor="middle" fill="#535353">+</text><rect x="67" y="51" width="102" height="32" fill="#ffebe0" stroke="#e3490d" stroke-dasharray="none"/><text x="118" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#9e340e">Ending C</text><rect x="196" y="51" width="102" height="32" fill="#ffebe0" stroke="#e3490d" stroke-dasharray="none"/><text x="247" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#9e340e">Ending D</text></svg></div>
</div>
<figcaption>Each circle is a first change. Each box stands for five later changes. Dashed boxes require new model calls. The orange boxes reuse saved code.</figcaption>
</figure>

On exploratory synthetic projects, after accounting for differences between starts, the choice of ending explained **89.2% of the remaining score variation on Qwen and 89.3% on gpt-oss**. Using the same ending for both starts cancels out what made that ending easy or hard for everyone. That’s a paired comparison.

Call the score for start A with ending C **R(A, C)**. If I use two shared endings, I average the two scores.

<div class="credit-math" aria-label="Grade of A equals the average of its scores with endings C and D"><i>Grade(A)</i> = [R(A, C) + R(A, D)] / 2</div>

In the fleet grid, look at rows A and B under columns C and D. A and B both passed the initial tests. A then passed the whole project with both endings. B failed with both. A’s average score is **5.69**. B still gets **2.23** for the tests it passed. That gives me different feedback for two answers that both looked right at first.

<details>
<summary>What the equations measure and where replay can be wrong</summary>

If I want to know how good start A is, I care about the average score when the model <em>sees A</em> and then writes the rest. Call that later code F. The expectation below means “average over possible endings.”

<div class="credit-math"><i>V(A)</i> = E<sub>F ∼ model(· | A)</sub> [R(A, F)]</div>

A single run gives me one sample, R(A, A), where the second A means the ending from run A. Asking the agent to finish A repeatedly gives me more samples. Replay uses endings written for other starts instead. It can penalize a good start if those endings rely on a different interface. That’s why I measured agreement with fresh attempts separately.

For request <em>t</em>, let <em>p</em> be the fraction of tests that pass and <em>q</em> be 1 if all its tests pass, otherwise 0. I split credit evenly between the two. I discount each later request by another factor of 0.9 and add one point if all six requests pass.

<div class="credit-math"><i>R</i> = ∑<sub>t=1…6</sub> 0.9<sup>t−1</sup> (p<sub>t</sub> + q<sub>t</sub>) / 2<br>+ 1 if all six pass</div>

The maximum is 5.68559. The checks in the grid show only whether the project passed all six requests. The numbers use the full score.

</details>

## Why 14 starts and two endings?

I already had 16 attempts per project. I simulated stopping 14 after the first request and letting the other two finish. Those two supplied the endings for the 14 starts. That gives me 28 combinations to test. No start gets its own ending, and the number 14 comes from the size of the saved batch. I haven’t shown it’s optimal.

The first request accounted for only 5.3% of the tokens on Qwen and 6.8% on gpt-oss in the exploratory data. Most of the cost was in finishing the project.

<figure>
  <img src="/assets/img/delayed-credit/01-grading.png" width="1920" height="1200" loading="lazy" alt="The baseline grades six complete runs. Keeping two full runs out of 16 lets us grade the other 14 starts against both endings. Agreement rose from 0.725 to 0.919 on Qwen and from 0.669 to 0.894 on gpt-oss." />
  <figcaption>Each circle represents a first change. The striped boxes are the only later changes I count toward generation in the shared setup. The cost includes both complete runs.</figcaption>
</figure>

I checked each grade against eight fresh continuations of that start. On 30 synthetic projects per model, **14 + 2 used 47.8% of the baseline’s prompt and output tokens on Qwen and 50.6% on gpt-oss.** Higher agreement means the grade better tracked what happened when the agent wrote new code. It measures a different thing from solve rate.

| How I graded the first change | Qwen3.5-9B | gpt-oss-20B |
|---|---:|---:|
| 6 starts, each with its own ending | 0.725 | 0.669 |
| 14 starts, each with its own ending | 0.724 | 0.670 |
| 14 starts, two shared endings | **0.919** | **0.894** |

The middle row is the important control. Generating more starts and keeping each one’s own ending barely moved agreement.

<details>
<summary>What I counted, what I left out and how uncertain the result is</summary>

I built 303 synthetic Python projects with six dependent requests each. The split was 230 for training, 19 for validation and 54 for testing. This offline comparison used 30 confirmation projects inside the training pool, separate from the 30 I used to explore the idea.

I centered scores within each group and measured alignment with the eight fresh continuations, correcting for noise in that reference. For each project I averaged over eight disjoint choices of two endings and compared against 16 rotating groups of six runs. Each project counted once. I kept the original outcomes for runs that hung.

The 98.33% paired project-bootstrap intervals for the alignment gains over six full runs were +0.096 to +0.330 for Qwen and +0.075 to +0.404 for gpt-oss, adjusted for three comparisons.

I counted prompts and outputs using saved token logs. Qwen went from 51,287 to 24,504 tokens per group and gpt-oss from 45,472 to 23,022. Counting only output tokens, the shared setup used 61.4% and 66.8% of baseline respectively. I excluded the fresh runs used for validation. Replaying more combinations costs extra test time. The token savings don’t establish a twofold speedup on GPUs.

</details>

<details>
<summary>What if I already generated six complete runs?</summary>

I can still use the other five endings to double-check each start. On **60 other synthetic projects**, I estimated how many fresh attempts I’d need to average to get a grade this reliable.

A conservative estimate was **three per start on Qwen and six on gpt-oss**. This is an estimate of grading accuracy. The six endings still came from just six runs, however many ways I recombined them.

I gave each start 30% of its own score and 70% of its average score with the other five endings. For four starts per project I used eight fresh continuations each to estimate how much outcomes varied. I compared the mean squared error of the centered grades against the estimated error of averaging different numbers of fresh attempts. I corrected for noise in the reference and fit the comparison scale on other projects.

The lower ends of the 95% bootstrap intervals were 3.48 and 6.49 attempts. I rounded down. The point estimates were 6.08 and 13.79. The latter extrapolates beyond the eight fresh attempts I measured, so I wouldn’t use it to forecast savings.

</details>

<details>
<summary>How often does a better first choice actually help?</summary>

I took the distinct first solutions that passed, ranked them using eight fresh endings each and scored the winner on eight different endings. Then I swapped the halves. Compared with choosing a passing solution at random, here’s the gain in finishing all six requests.

| Choice available | gpt-oss | Qwen |
|---|---:|---:|
| All options, 60 projects | +9.37 points | +2.90 points |
| Two each, 55 projects where both had a choice | +2.44 | +1.34 |
| Two each, after removing flagged projects | ≈ +0.67 | ≈ +0.67 |

In the first row, a project with no choice contributed zero. The last row was a follow-up on 39 projects. Some first solutions could pass incomplete tests while already containing a bug. The model gap shrank when I limited the options, and these numbers include the benefit of catching existing bugs. They can’t tell me how much foresight the model learned.

</details>

## Did training improve?

I trained Qwen3.5-9B two ways. Both got six full runs per group. One learned from each run’s own score. The other also got feedback from the five swaps. I only updated the model on the first change. This was a separate training experiment. Neither arm used the 14 + 2 layout.

<!-- chart:training -->

**The original replay was inconclusive.** On 54 synthetic test projects and three paired seeds, shared grading trailed by 0.25 percentage points (95% interval −1.23 to +0.70). Then I noticed that the replay sampler had used a different prompt from training.

**On the training prompt, shared grading lost.** I took first answers from the live runs and rescored them against the same saved endings. Ordinary RL improved on the untrained model by 4.52 points. Shared grading finished 2.98 points behind ordinary RL (95% interval −4.88 to −1.31). The first request itself passed 63.73% versus 68.36% of the time. Sampling also changed, so I can’t attribute the difference between evaluations solely to the prompt.

**When the agent wrote all six changes itself**, shared training finished 77/648 projects versus 73/648. The interval for that gain ran from −1.70 to +2.93 points.

<details>
<summary>The training equations and the checks behind the result</summary>

For start <em>i</em>, the baseline used its own score R(i, i). The shared version used the blend below. The mean is over the five other endings.

<div class="credit-math"><i>Gᵢ</i> = 0.3 R(i, i) + 0.7 mean<sub>j ≠ i</sub> R(i, j)</div>

In both versions I subtracted the average grade of the six starts and divided by the same fixed scale. This gives the advantage, the weight that tells training how strongly to favor or discourage a first answer.

<div class="credit-math"><i>Aᵢ</i> = (Gᵢ − mean(G)) / 0.8</div>

I evaluated update 25 for three paired seeds. On 54 test projects I sampled 16 starts per checkpoint, including the base model, for 6,048 first answers. The primary metric was the fraction of requests two through six that passed with saved later code, weighting Qwen and Astra endings equally. The base scored 43.92%.

The primary comparison required improvement on all three seeds and an interval above zero. The three differences were +0.16, −0.59 and −0.33 points. Dropping ten projects previously used for exploration left −0.63 points on the remaining 44. The follow-up rescored 1,512 live attempts. Two timeouts stayed in the denominator of 10,584 combinations.

</details>

## What went wrong with the updates?

Averaging scores made them closer together. With a fixed divisor, that also made the learning weights smaller.

| Qwen training | Standard | Shared |
|---|---:|---:|
| Typical training weight (advantage RMS) | 1.141 | 0.726 |
| Average gradient norm | 0.200 | 0.127 |
| Policy change (KL at update 25) | 0.0176 | 0.0102 |

In one training seed, **16 of 391 perfect runs got a negative weight** under shared grading, versus 0 of 400 with ordinary grading. In 15 of those 16, the code exposed different names from the ones another ending expected. A mismatch can look like poor foresight even when the agent could adapt.

<details>
<summary>Could matching the size of the updates fix it?</summary>

I replaced the fixed divisor in replay with a running estimate of the size of the advantages. Here’s the estimated change in reward pressure versus ordinary grading.

| Offline estimate | Fixed scale | Running scale |
|---|---:|---:|
| Qwen3.5-9B | −0.0613 | +0.1331 |
| gpt-oss-20B | −0.0507 | +0.1392 |

I averaged each training weight times the answer’s score on fresh attempts, centered within its group, then subtracted the standard method’s average. A negative difference means less estimated reward per step than the baseline. These are proxy units, not percentage points of tasks solved.

This separate check used 30 confirmation projects per model, groups of eight starts and batches of eight groups. The running estimate used a decay of 0.85. Adjusted 98.33% bootstrap intervals for the running-scale differences were +0.086 to +0.205 on Qwen and +0.088 to +0.193 on gpt-oss. The fixed-scale interval included zero on Qwen. This checks the weights against saved outcomes without updating a model.

This is a reason to test the scale. It doesn’t establish that the smaller weights caused the training loss.

</details>

I also asked whether sharing helped mostly by silencing noisy groups. On 30 gpt-oss projects, alignment with a reference gradient rose from 0.419 to 0.662 just by keeping ordinary scores on the groups where sharing made an update. Shared grades with four endings reached 0.742. Only six groups were active, and three supplied over 90% of the absolute dot product. The mask itself needed both sets of scores. I can’t yet turn it into a cheap training rule.

<details>
<summary>Was the benefit in the grades, the groups or the token count?</summary>

<!-- chart:credit -->

The gradient check used 360 first answers with length differences accounted for. I measured whether each proposed update pointed in the same direction as an update based on independent endings. I never applied the updates. When each project got one vote, the advantage of sharing two endings was +0.043, with an interval from −0.045 to +0.117.

In a separate replay on the same 30 projects, I checked the **weights** assigned to 12 starts across 1,920 choices of samples. I counted a zero when the group supplied no direction. Ordinary grades scored 0.1270 per project versus 0.1139 with four shared endings. Restricting both to the same active groups changed that to 0.0666 versus 0.0999. Sharing can change which answers get rewarded even after accounting for which groups get skipped.

Per generated token the picture looked better. But dropping three influential projects made the result at matched token cost uncertain. The token count also leaves out tests and training.

</details>

And if I just wanted to **pick one answer**, the longest passing code beat shared scores on all four synthetic panels I checked. On the gpt-oss confirmation set it scored 38.46% versus 34.89%.

## What changes on real repositories?

A patch written for one checkout may conflict with another. I asked a model to resolve conflicts on 17 deliberately broken starting patches. It silently fixed the original bug in **12/17**. That would give the first patch credit for the repair.

I restricted edits to conflicts with a three-way merge and checked whether the change under test survived. False passes fell to **0/17**. Fourteen kept the original failure and the others didn’t yield a false pass.

| Across 96 swaps | Result |
|---|---:|
| Standard merge applied | 49/96 (51%) |
| Guarded merge applied | 75/96 (78%) |
| Agreed with a fresh second patch when applied | 72/75 (96%) |
| Agreed across all attempts | 72/96 (75%) |

Repair used 531 payload tokens per attempted swap versus 2,597 for a fresh second patch. The 96% agreement is conditional on applying the patch. Across nine discovery tasks, fresh second attempts never separated the passing first solutions. Eight tasks always passed and one always failed. Getting the merge right still leaves the harder question open.

### Can a small model learn from these histories?

I trained Inkling 2 Mini on 18 two-request histories from six repos, with four attempts each. It could edit one function per request. Success required passing the first request immediately and both suites after the second edit. Supervised fine-tuning used positive examples from the same rollouts. This pilot used ordinary rewards.

| Seven development histories from three other repos | First passed | Both steps completed |
|---|---:|---:|
| Base | 10/28 | 2/28 |
| Supervised | 10/28 | 2/28 |
| On-policy RL | 11/28 | 2/28 |
| Separate run replacing six histories with generated tasks | 13/28 | 3/28 |

Every completion in the two RL pilots came from **one SQLParse history**. I changed task difficulty and checks in the mixed run. One more solve on an already examined set can’t establish transfer. Two blind reviewers each spotted the generated titles 36/36 times. Rewriting real requests was harder to identify, at 32/56 each, but those judgments came from just 14 histories.

I also tried sharing follow-ups from the real-only training run. Of 22 possible directed swaps between passing starts, only two passed the compatibility checks. Both still failed the second request. I never got two starts I could compare under a common third ending.

The editing limit mattered. Replaying the developers’ own first fixes worked on 6/18 histories with one function, 16/18 with one file and 18/18 with all relevant files. In a separate four-history check with multiple files and public guides, Claude and Neon each completed 2/4. All edits cleared the parser. Three original developer changes also broke older tests, so I check new requirements and regressions separately.

## What actually got faster?

<!-- chart:cost -->

The three timings cover **different work**. The generation test used reconstructed prompts and fixed output lengths. The update test skipped zero-weight batches of examples while keeping the original denominator. Across two cached replays in reversed order, the update saving was 35.6%. A positive penalty for drifting from the base model can still produce gradients on zero-reward data.

In the real-only pilot, all four first attempts failed in 13 groups. Under the strict reward, **52 of 72 follow-ups could no longer earn any credit**. They consumed 41.7% of generated tokens. Regrading without them kept every training weight and completion decision. If the goal included recovering from a bad first edit, that shortcut could throw away useful experience.

In a timing simulation I waited for the first grades before asking for any follow-ups. I charged full generation time if even one follow-up remained in a batch. That projected **1.20×** overall speed, falling to **1.13×** with one influential batch removed.

I’d now measure whether the same saving survives waiting for grades, generating new answers and updating the model. The test I care about is **more complete projects on unseen repositories per GPU-hour**. To learn foresight specifically, I need many more cases where two starts work today and fresh follow-ups reliably favor one tomorrow.

<details>
<summary>Related work and where this fits</summary>

[SWE-bench](https://arxiv.org/abs/2310.06770) tests whether an agent can resolve an issue in an existing repository. Here I used synthetic projects with intentionally interchangeable modules, so there’s still a gap to real PRs. [OmegaPRM](https://arxiv.org/abs/2406.06592) explores continuations to locate mistakes in reasoning. [EPIG-Tree](https://arxiv.org/abs/2609.20004) studies where to branch during generation.

The closest ideas to the reuse here are [CRAFT](https://arxiv.org/abs/2606.29476), which uses sibling runs for token-level credit, and [TEX](https://arxiv.org/abs/2610.27290), which runs generated tests across patches. In this experiment I keep the tests fixed, combine an early module with later modules from another run, then execute the result. These are conceptual comparisons. I didn’t benchmark against those papers.

</details>
