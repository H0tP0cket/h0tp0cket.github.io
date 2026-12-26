---
title: "When a coding agent gets stuck, what should we undo?"
slug: "what-agent-experiments-measure"
topic: "Agent recovery"
preview: "restore"
subtitle: "I built a way to rewind the files, the running environment and the conversation separately. One of the first things I had to undo was my own conclusion."
summary: "I audited 936 runs, isolated a misleading undo message, then tested 18 interventions at 48 stalls. None reliably beat letting the agent continue."
date: "2026-12-23"
updated: "2026-12-25"
og_image: "/assets/img/post3/fig1_rewind_placebo.png"
code_url: "https://github.com/H0tP0cket/de-re-composev1"
paper_url: "https://github.com/H0tP0cket/de-re-composev1/blob/main/paper/exp48-preprint.pdf"
canary: "true"
---

I thought I’d found a place where rewinding a coding agent saved it. I put the two workspaces next to each other. **The files I was grading were identical.**

The agent had seen different messages. One of them said I’d undone its work. That sent me back to two questions. When can I tell an agent is stuck? And if I can tell, what should I change?

<h2 id="detect">Could I see failure coming?</h2>

In my first scan of 587 runs, successful agents spent more of their commands editing files in 11 of 14 task and model pairs. I wanted to use that as an early warning. Then I found this shortcut in my parser.

```python
if (ref.get("size_bytes") or 0) > 12000:
    continue
```

It quietly dropped 1,530 of 42,929 calls, including the large commands that wrote entire files. Restoring them flipped the direction of the edit-share difference in four pairs.

Two more things were wrong. Successful runs stopped earlier, so measuring the whole run counted retries I couldn’t have seen when making the decision. I’d also picked up 96 runs where the worker received privileged hints.

I removed those runs and audited 936 ordinary Terminal-Bench 4 runs, 76 original trajectories and 860 branches. For the early warning I compared runs from the same checkpoint under the same feedback protocol, using only what was visible by first submission. I summarized those within-group comparisons, keeping different workers and protocols separate.

<div class="credit-math"><i>AUROC</i> = P(a randomly chosen success ranks above a failure) + ½ P(tie)</div>

Edit share scored **0.506**. Chance is 0.5. The apparent predictor had almost nothing left. After a failed submission, resubmitting without an edit was more revealing. In one feedback setting that happened in 16 of 172 eventual failures and none of 40 successes. It missed most failures and came too late to serve as an early warning.

<h2 id="rewind">What did the agent think I’d undone?</h2>

In the [first rewind pilot](https://github.com/H0tP0cket/stall-rewind-pilot), I restored a DeepSeek V4.1 Flash run on a production-planning task from step 20 to step 17. The early comparison mixed two different kinds of submission feedback. Only the rewind branch got this message.

> Part of your earlier work was undone or removed from view.

At step 20, the agent had been inspecting data and considering two interpretations. It hadn’t written the SQL yet. So I reran the comparison with consistent submission feedback, then tried the message on its own.

<!-- chart:rewind -->

With no notice, a completely fresh start got 2/10 and continuing from step 30 got 0/10. The difference between steps 17 and 20 was uncertain (two-sided Fisher test, p = 0.582). Adding the notice without touching the files looked promising too, but ten attempts on one checkpoint couldn’t establish that effect either.

The useful finding was experimental. A bookkeeping line becomes an intervention the moment the model reads it.

## A better control for changing the past

I started recording the conversation, file contents, runtime and tool observations at every turn. I only branched from a checkpoint after verifying that I could restore it. That let me keep the chat while rolling back files, keep the files while clearing the chat, or change what the agent remembered about a failed approach.

In [Decompose, then recompose?](https://github.com/H0tP0cket/de-re-composev1), I collected **889 branches from 48 stalls** in 25 original runs across 20 tasks. A progress clock flagged stalls and a judge checked them. Each branch had a 40,000-generated-token budget. The comparison was always with continuing from the same state.

<!-- chart:stalls -->

I averaged repeats at each checkpoint first, so checkpoints with more branches didn’t get extra votes. The quantity I cared about was the change in the probability of solving from that particular state.

<div class="credit-math"><i>Effect</i> = mean across states of (solve rate after edit − solve rate if continued)</div>

Across 18 interventions, I didn’t find a reliable improvement. A free-form summary of the conversation was particularly uneven. On 28 matching Flash states, solves fell from 48.2% to 32.1%. On 18 matching Luna states both were 16.7%. Removing the reasoning from a short structured history also removed a median 83% of its text. I couldn’t isolate the value of reasoning from the amount of context lost.

<details>
<summary>Why the study had limited room to find a win</summary>

Before testing interventions I tried continuing from the last point of progress. Only 11 states had a successful earlier retry. In 14, nothing I tried solved the task. In 23 there was no earlier progress point to restore. The 889 branches share origins, and I tried many interventions. The useful sample is much smaller than the headline count.

I also found comments in some SWE-smith tasks that described the bug. [The audit](https://github.com/H0tP0cket/de-re-composev1/blob/main/notes/swe-smith-comment-leaks.md) explains how that could change the search.

</details>

## What if the missing piece is information?

In a separate diagnosis on three tasks with the original Flash model, a blind rollback at the point of divergence solved 2/24. Giving the agent a privileged description of how a winning approach differed solved 21/24. That’s a check on what the agent can do **if someone already knows the answer**. An ordinary agent doesn’t get that information.

I tried a more realistic source of information. A second agent read the files without seeing the stuck conversation or the hidden tests. I sent its report back to the original agent. The results went in opposite directions on different Opus 5.5 checkpoints.

<!-- chart:auditor -->

On the first two checkpoints, asking the stuck agent to audit itself also got 0/6. On the other two, the fresh auditor missed bugs and confidently endorsed faulty code. I only knew which reports were good **after** checking them. That’s the problem a practical recovery method has to solve.

<details>
<summary>How much would perfectly targeted information help?</summary>

In an earlier Opus 5.5 pilot, continuing after a failed submission solved 6/15. Naming the failed checks raised that to 14/15. At a different checkpoint, rolling back alone solved 3/12. Giving the agent a description of a winning approach instead solved 11/12. These attempts came from two tasks. The hints deliberately used information I withheld from the blind auditor.

</details>

I’d next look for a small check the agent can run itself that distinguishes two explanations for the failure. Then I’d give both branches the same time and the same wording and vary only the evidence they receive.

[Preprint](https://github.com/H0tP0cket/de-re-composev1/blob/main/paper/exp48-preprint.pdf) · [Branch records](https://github.com/H0tP0cket/de-re-composev1/blob/main/data/exp48-branches.csv) · [Paired analysis](https://github.com/H0tP0cket/de-re-composev1/blob/main/analysis/paired_vs_continue.py)
