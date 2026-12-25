---
title: "Can we teach coding agents to write code we can build on?"
slug: "learning-from-failed-runs"
subtitle: "Six attempts at a billing app. All six failed. The model had already written every line it needed."
summary: "Reusing later code gave me a better way to grade early decisions with about half the tokens on 30 synthetic projects. The first training test showed no clear gain."
date: "2026-12-24"
updated: "2026-12-24"
og_image: "/assets/img/delayed-credit/01-grading.png"
thumb: "/assets/img/delayed-credit/01-grading.png"
---

<link rel="stylesheet" href="/assets/delayed-credit/replay.css">

Ever merged a PR that passed every test, then spent the next five PRs working around it?

I kept thinking about the reverse. What if the first change was good, but the agent messed up five steps later? If I give the whole run a zero, how does it learn which part to keep?

I tried swapping the first change between runs and testing the result. **I graded 14 versions of the first change more accurately than I’d graded six, using about half the tokens.** I saw that on two models across 30 synthetic projects. When I tried training an agent with feedback from swaps, I didn’t see a clear gain.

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

<figure>
  <img src="/assets/img/delayed-credit/02-billing.png" width="1920" height="1080" loading="lazy" alt="Run A passed five requests and B passed four. Combining A’s first module with B’s last five passed all six." />
  <figcaption>The letter tells you which run wrote the code. The reverse swap failed. This narrows the difference down to the first module, which contains several functions.</figcaption>
</figure>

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

There’s a catch. Code written after B might rely on details of B. If I’d actually started the agent from A, it might have written something different. A swap tells me what works together. To find out how well that predicts what the agent will do next, I need fresh runs too.

## Where this fits into RL

When I grade saved code offline, I get a score. In reinforcement learning (RL), I use that score to change what the model is more likely to write next time. The tricky part is deciding **how much credit the first change deserves**.

Here are four ways to answer that question for the same two starting solutions.

<figure>
<div class="credit-methods">
<div><div><b>Run today’s tests</b><small>A and B both pass. The first request gives them the same grade.</small></div><svg viewBox="0 0 310 90" aria-hidden="true"><circle cx="25" cy="23" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="28" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">A</text><path d="M41 23 H121" stroke="#919390" stroke-width="1.5"/><text x="192" y="28" font-family="Menlo,monospace" font-size="18" text-anchor="middle" fill="#9e340e">✓ passes</text><circle cx="25" cy="67" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="72" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">B</text><path d="M41 67 H121" stroke="#919390" stroke-width="1.5"/><text x="192" y="72" font-family="Menlo,monospace" font-size="18" text-anchor="middle" fill="#9e340e">✓ passes</text></svg></div>
<div><div><b>Score each run on its own</b><small>A gets credit for what happened after A. B gets credit for what happened after B.</small></div><svg viewBox="0 0 310 90" aria-hidden="true"><circle cx="25" cy="23" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="28" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">A</text><path d="M41 23 H80" stroke="#939693" stroke-width="1.5"/><rect x="80" y="7" width="196" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="none"/><text x="178" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">Ending A</text><circle cx="25" cy="67" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="72" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">B</text><path d="M41 67 H80" stroke="#939693" stroke-width="1.5"/><rect x="80" y="51" width="196" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="none"/><text x="178" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">Ending B</text></svg></div>
<div><div><b>Ask for fresh attempts</b><small>Have the model finish each start several times. Average the scores for each start.</small></div><svg viewBox="0 0 310 90" aria-hidden="true"><circle cx="25" cy="23" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="28" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">A</text><path d="M41 23 H67" stroke="#939693" stroke-width="1.5"/><text x="182" y="28" text-anchor="middle" fill="#535353">+</text><rect x="67" y="7" width="102" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="4 3"/><text x="118" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">new 1</text><rect x="196" y="7" width="102" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="4 3"/><text x="247" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">new 2</text><circle cx="25" cy="67" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="72" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">B</text><path d="M41 67 H67" stroke="#939693" stroke-width="1.5"/><text x="182" y="72" text-anchor="middle" fill="#535353">+</text><rect x="67" y="51" width="102" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="4 3"/><text x="118" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">new 3</text><rect x="196" y="51" width="102" height="32" fill="#fbfbf8" stroke="#626565" stroke-dasharray="4 3"/><text x="247" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#131515">new 4</text></svg></div>
<div><div><b>Replay the same later code</b><small>Try A and B with the exact same endings from C and D. Rerun the tests.</small></div><svg viewBox="0 0 310 90" aria-hidden="true"><circle cx="25" cy="23" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="28" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">A</text><path d="M41 23 H67" stroke="#939693" stroke-width="1.5"/><text x="182" y="28" text-anchor="middle" fill="#535353">+</text><rect x="67" y="7" width="102" height="32" fill="#ffebe0" stroke="#e3490d" stroke-dasharray="none"/><text x="118" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#9e340e">Ending C</text><rect x="196" y="7" width="102" height="32" fill="#ffebe0" stroke="#e3490d" stroke-dasharray="none"/><text x="247" y="28" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#9e340e">Ending D</text><circle cx="25" cy="67" r="16" fill="#ffebe0" stroke="#e3490d" stroke-width="1.6"/><text x="25" y="72" font-family="Menlo,monospace" font-size="17" text-anchor="middle" fill="#ab350a">B</text><path d="M41 67 H67" stroke="#939693" stroke-width="1.5"/><text x="182" y="72" text-anchor="middle" fill="#535353">+</text><rect x="67" y="51" width="102" height="32" fill="#ffebe0" stroke="#e3490d" stroke-dasharray="none"/><text x="118" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#9e340e">Ending C</text><rect x="196" y="51" width="102" height="32" fill="#ffebe0" stroke="#e3490d" stroke-dasharray="none"/><text x="247" y="72" font-family="Menlo,monospace" font-size="16" text-anchor="middle" fill="#9e340e">Ending D</text></svg></div>
</div>
<figcaption>Each circle is a first change. Each box stands for five later changes. Dashed boxes require new model calls. The orange boxes reuse saved code.</figcaption>
</figure>

In outcome-based [GRPO](https://arxiv.org/abs/2402.03300), the model generates several answers and learns from how each scored relative to the group. My baseline uses that idea. I grade a first change by how its own run did across all six requests. With replay, I let that change earn credit in other runs too. The part I’m experimenting with is the grade that goes into training.

Fresh attempts let the agent adapt. Replay gives every candidate the same later code to work with. Could replay predict how well a fresh attempt would go?

Think of two developers getting graded on different follow-up work. One gets a straightforward feature. The other inherits a mess. How much of the grade tells you who wrote the better first change?

In an exploratory replay, I separated out differences between starting solutions. **Which ending I used explained about 89% of the remaining variation in scores** (89.2% on Qwen and 89.3% on gpt-oss). Giving both starts the same ending cancels out whatever makes that ending easier or harder for everyone. Statisticians call this a *paired block design*. The tests stay fixed. I’m sharing the actual code written for the next five requests.

### The math, with a real example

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

## Why finish every version of the project?

Once I could reuse endings, I had a second question. How much code did I need to generate in the first place?

In the exploratory data, the first change used just **5.3% of the total tokens on Qwen and 6.8% on gpt-oss**, counting prompts and outputs. Almost all the tokens went into the five changes that followed. That’s why reusing just a few endings can save so much.

I had 16 saved attempts per project. I simulated keeping only the first change from 14 of them, and keeping the other two runs in full. Those two supplied the endings. I graded each of the remaining 14 starts against both endings, for **28 pairings**.

That’s where 14 comes from. Setting the two originals aside means nobody gets to use an ending written specifically for their own solution. I tried other splits too. This one looked promising enough to check on a separate set of projects.

<figure>
  <img src="/assets/img/delayed-credit/01-grading.png" width="1920" height="1200" loading="lazy" alt="The baseline grades six complete runs. Keeping two full runs out of 16 lets us grade the other 14 starts against both endings. Agreement rose from 0.725 to 0.919 on Qwen and from 0.669 to 0.894 on gpt-oss." />
  <figcaption>Each circle represents a first change. The striped boxes are the only later changes I count toward generation in the shared setup. The cost includes both complete runs.</figcaption>
</figure>

I checked the grades against **eight fresh attempts to finish each starting solution**. Did starts with higher grades actually do better when the agent wrote the rest from scratch?

On 30 synthetic projects per model, agreement improved on both models. Qwen used **47.8%** as many grading tokens as six full runs. For gpt-oss it was **50.6%**.

One obvious objection is that I changed two things. Maybe the grades look better just because I compared more starts. So I went back and scored the **same 14 starts** using their own endings. Agreement barely moved from the six-run baseline.

| How I graded the first change | Qwen3.5-9B | gpt-oss-20B |
|---|---:|---:|
| 6 starts, each with its own ending | 0.725 | 0.669 |
| 14 starts, each with its own ending | 0.724 | 0.670 |
| 14 starts, two shared endings | **0.919** | **0.894** |

These are agreement scores. A score of 0.919 doesn’t mean the agent solved 91.9% of projects. The middle row is a follow-up check, and generating all 14 endings costs more.

<details>
<summary>What I counted, what I left out and how uncertain the result is</summary>

I built 303 synthetic Python projects with six dependent requests each. The split was 230 for training, 19 for validation and 54 for testing. This offline comparison used 30 confirmation projects inside the training pool, separate from the 30 I used to explore the idea.

I centered scores within each group and measured alignment with the eight fresh continuations, correcting for noise in that reference. For each project I averaged over eight disjoint choices of two endings and compared against 16 rotating groups of six runs. Each project counted once. I kept the original outcomes for runs that hung.

The 98.33% paired project-bootstrap intervals for the alignment gains over six full runs were +0.096 to +0.330 for Qwen and +0.075 to +0.404 for gpt-oss, adjusted for three comparisons.

I counted prompts and outputs using saved token logs. Qwen went from 51,287 to 24,504 tokens per group and gpt-oss from 45,472 to 23,022. Counting only output tokens, the shared setup used 61.4% and 66.8% of baseline respectively. I excluded the fresh runs used for validation. Replaying more combinations costs extra test time. The token savings don’t establish a twofold speedup on GPUs.

</details>

## What if I already paid for six full runs?

I can still use the other five endings to double-check each start. On **60 other synthetic projects**, I estimated how many fresh attempts I’d need to average to get a grade this reliable.

A conservative estimate was **three per start on Qwen and six on gpt-oss**. This is an estimate of grading accuracy. The six endings still came from just six runs, however many ways I recombined them.

<details>
<summary>How I got three and six</summary>

I gave each start 30% of its own score and 70% of its average score with the other five endings. For four starts per project I used eight fresh continuations each to estimate how much outcomes varied. I compared the mean squared error of the centered grades against the estimated error of averaging different numbers of fresh attempts. I corrected for noise in the reference and fit the comparison scale on other projects.

The lower ends of the 95% bootstrap intervals were 3.48 and 6.49 attempts. I rounded down. The point estimates were 6.08 and 13.79. The latter extrapolates beyond the eight fresh attempts I measured, so I wouldn’t use it to forecast savings.

</details>

## What happens when the patches conflict?

On real repositories, sometimes the later patch won’t even apply. I tried 96 swaps across nine tasks in Django, attrs and Starlette. A standard three-way merge worked for 49 of them.

I thought I could ask a model to resolve the conflicts. Then I gave it 17 first patches I knew were broken. **It silently fixed the original bug in 12 of 17 cases.** I would have given the first patch credit for a fix the model made during grading.

I switched to a three-way diff (`diff3`), limited edits to the conflict and checked that the merge preserved the change under test. False passes fell from **12/17 to 0/17**. Fourteen merges preserved the failure, the guard caught two attempted fixes and one conflict stayed unresolved.

| Across 96 swaps | Result |
|---|---:|
| Standard merge applied | 49/96 (51%) |
| Guarded merge applied | 75/96 (78%) |
| Agreed with a fresh second patch when applied | 72/75 (96%) |
| Agreed across all attempts | 72/96 (75%) |

Repair averaged **531 payload tokens per attempted swap** versus **2,597** to write a fresh second patch, about one fifth as many. This was a small exploratory check on two-patch sequences. I still need to see whether it holds up on longer projects.

## Did the agent actually get better?

This was the part I cared about most. **No clear win.**

I trained Qwen3.5-9B two ways. Both got six full runs per group. One learned from each run’s own score. The other also got feedback from the five swaps. I only updated the model on the first change.

That distinction matters. The training test asks whether I can learn more from the same six runs. I haven’t trained on the cheaper 14-start setup.

<figure>
  <img src="/assets/img/delayed-credit/03-training.png" width="1920" height="1200" loading="lazy" alt="In replay Qwen passed 44.79% of later requests with standard grading and 44.54% with shared grading. The lower illustration shows two initially passing solutions diverging over later changes." />
  <figcaption>The bars show the measured result across 54 test projects. The bottom is an illustration of the kind of training example I want to find.</figcaption>
</figure>

In replay, standard training passed 44.79% of later requests and shared grading passed 44.54%. The small difference could go either way.

I also let both agents write the entire project. The one trained with swaps finished **77 of 648** attempts. Standard training finished **73 of 648**. Four extra finishes is well within the uncertainty, and the swap-trained model passed the first request less often, 413 times versus 443.

<details>
<summary>The training equations and the checks behind the result</summary>

For start <em>i</em>, the baseline used its own score R(i, i). The shared version used the blend below. The mean is over the five other endings.

<div class="credit-math"><i>Gᵢ</i> = 0.3 R(i, i) + 0.7 mean<sub>j ≠ i</sub> R(i, j)</div>

In both versions I subtracted the average grade of the six starts and divided by the same fixed scale. This gives the advantage, the weight that tells training how strongly to favor or discourage a first answer.

<div class="credit-math"><i>Aᵢ</i> = (Gᵢ − mean(G)) / 0.8</div>

I evaluated update 25 for three paired seeds. On 54 test projects I sampled 16 starts per checkpoint, including the base model, for 6,048 first answers. The primary metric was the fraction of requests two through six that passed with saved later code, weighting Qwen and Astra endings equally. The base scored 43.92%.

Shared minus standard was −0.25 percentage points, with a 95% interval from −1.23 to +0.70. The three seed differences were +0.16, −0.59 and −0.33 points. My rule required improvement on all three and an interval above zero. Excluding ten projects previously used to explore the recipe left −0.63 points on the other 44. On full live projects, the difference was +0.62 points with a 95% interval from −1.70 to +2.93.

I also found that the replay sampler and live sampler used different system prompts and seeds. The replay sampler omitted the project name and module instructions. I rescored 1,512 saved live attempts including the base model and reproduced every original pass vector. Using those first answers with the saved endings moved the replay difference to −2.98 points. Two of 10,584 combinations timed out and stayed in the denominator. This follow-up can’t separate the effects of the prompt and sampling.

</details>

## Did cleaner feedback also make it quieter?

Here’s the part I missed. Say two answers get grades of 9 and 5. Now give them 8 and 7. The same answer wins, but if I use the gap to teach the model, the second pair gets a quarter of the weight.

I divided both methods’ scores by the same number after subtracting the group average. Averaging over endings brought scores closer together. In the three Qwen training runs per method, **the typical weight on each answer fell 36%**. The gradients shrank almost exactly as much.

| Qwen training | Standard | Shared |
|---|---:|---:|
| Typical training weight (advantage RMS) | 1.141 | 0.726 |
| Average gradient norm | 0.200 | 0.127 |
| Policy change (KL at update 25) | 0.0176 | 0.0102 |

KL tracks how far the model’s predictions moved from the reference model. It fell about 42%. So I tried a simple fix **offline**. Instead of always dividing by 0.8, I used a running estimate of the size of the weights in recent batches (`ema_rms`).

I checked whether the biggest positive weights went to answers that did well on fresh attempts. Here’s how much better or worse shared grading scored than standard grading on that check.

| Offline estimate | Fixed scale | Running scale |
|---|---:|---:|
| Qwen3.5-9B | −0.0613 | +0.1331 |
| gpt-oss-20B | −0.0507 | +0.1392 |

The estimated advantage flipped from negative to positive on both models. **I haven’t retrained with that fix.** The smaller weights could explain part of the training result. They can’t explain what happens when the grades tie.

<details>
<summary>What the offline numbers mean</summary>

I averaged each training weight times the answer’s score on fresh attempts, centered within its group, then subtracted the standard method’s average. A negative difference means less estimated reward per step than the baseline. These are proxy units, not percentage points of tasks solved.

This separate check used 30 confirmation projects per model, groups of eight starts and batches of eight groups. The running estimate used a decay of 0.85. Adjusted 98.33% bootstrap intervals for the running-scale differences were +0.086 to +0.205 on Qwen and +0.088 to +0.193 on gpt-oss. The fixed-scale interval included zero on Qwen. This checks the weights against saved outcomes without updating a model.

</details>

## What if the best answers tie?

Imagine ten answers. Eight break immediately. Two pass. A grader can look great by putting those two above the other eight and still have no idea which of the two I should build on.

I found a version of that problem in the data. On **15 of 30 gpt-oss projects**, the passing starts tied under every shared ending I checked, yet fresh attempts sometimes succeeded and sometimes failed. Some of that could be luck. The grades gave me no way to tell.

I also tried picking the longest answer that passed the first request. When I let the model finish from there, the replay grader didn’t reliably beat that rule on either model.

<details>
<summary>How often ties happened and what the model learned from</summary>

Across the 14-start groups with at least two passing answers, the two shared endings gave different scores to passing answers in only 44% of groups on Qwen and 33% on gpt-oss. A large improvement on some groups can coexist with ties on many others.

For the length check I tried all 120 choices of two endings, kept groups where every start failed and averaged ties. I evaluated each pick with eight fresh continuations. On the confirmation projects, the shared grader versus length finished all six requests 15.60% versus 15.87% of the time on Qwen and 35.82% versus 38.46% on gpt-oss. Both difference intervals included zero.

In 7,200 training examples, differences among already-passing answers accounted for 21% of the shared method’s squared training weights, versus 56% for the baseline. Some extra variation could be luck. The shared method also produced smaller gradients. A different scale could affect learning strength, but multiplying two identical scores by a bigger number leaves them tied.

</details>

## What I’d try next

I want more examples like the billing app, with one extra check. **Does the same first change keep winning when the agent writes the rest again?** One successful swap is a clue. I’d want to see the difference repeat before teaching it to the model.

When I looked back at gpt-oss, just three of the 30 projects accounted for most of the link between higher grades and later success among passing starts. That makes me curious whether finding the right examples matters more than tweaking the formula.

<details>
<summary>What “three projects” means</summary>

I ranked projects by how closely higher shared grades among passing answers tracked full-project success over eight fresh attempts per answer. I measured that relationship again using eight other attempts. Freight customs, fleet dispatch and port berthing accounted for 89.7% of the positive covariance in the second half. It tells me how concentrated the association was. I can’t infer how much the model learned from those projects. I’d already seen both halves, and the equivalent check on Qwen’s exploratory set was inconsistent. I’m treating this as a lead.

</details>

First I’d look for those decisions cheaply in runs we already have. Then I’d give both training methods the same examples. I’d compare each against training on the usual mix. If both improve, better examples may be doing the work. If replay adds something on top, that’s a reason to keep it.

The result I want is pretty simple. Can an agent finish **more unfamiliar projects per GPU-hour** without getting worse at the first request? And when the next PR comes in, can it build on what it wrote?

<details>
<summary>Related work and where this fits</summary>

[SWE-bench](https://arxiv.org/abs/2310.06770) tests whether an agent can resolve an issue in an existing repository. Here I used synthetic projects with intentionally interchangeable modules, so there’s still a gap to real PRs. [OmegaPRM](https://arxiv.org/abs/2406.06592) explores continuations to locate mistakes in reasoning. [EPIG-Tree](https://arxiv.org/abs/2609.20004) studies where to branch during generation.

The closest ideas to the reuse here are [CRAFT](https://arxiv.org/abs/2606.29476), which uses sibling runs for token-level credit, and [TEX](https://arxiv.org/abs/2610.27290), which runs generated tests across patches. In this experiment I keep the tests fixed, combine an early module with later modules from another run, then execute the result. These are conceptual comparisons. I didn’t benchmark against those papers.

</details>
