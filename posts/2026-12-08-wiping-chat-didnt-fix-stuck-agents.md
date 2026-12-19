---
title: "wiping chat didn't fix my stuck agents"
slug: "wiping-chat-didnt-fix-stuck-agents"
subtitle: "Counterfactual context wipes, rewinds, blind fresh-eyes audits, and a hint-leak audit on stuck Terminal-Bench 4 runs."
summary: "Across 889 state-recomposition branches and cross-model Keep vs. Flush trials on Terminal-Bench 4, wiping, summarizing, or stripping reasoning rarely helped stuck runs and often hurt. A blind fresh-eyes audit rescued 5/6 locked-in Opus states vs 0/6 self-audit (p = 0.0152) unless false positives poisoned the worker, and a Dec 16 audit caught that 14/16 of my own Nov 30 oracle hints had leaked the fix."
date: "2026-12-08"
updated: "2026-12-17"
og_image: "/assets/img/post1/fig1_keep_vs_flush_reversal.png"
thumb: "/assets/img/post1/fig1_keep_vs_flush_reversal.png"
canary: "true"
---

When my coding agents got stuck on long [Terminal-Bench 4](https://tbench.ai/) tasks, my first guess was that a bloated conversation was dragging them down. I tested clearing, summarizing, stripping reasoning from, and rewinding mid-run histories by branching directly from saved checkpoints across Claude Haiku 5.5, DeepSeek V4.1 Flash, and Claude Opus 5.5. Across an 889-branch state-recomposition sweep and paired Keep vs. Flush batches, wiping or compacting chat rarely rescued stuck agents and frequently broke runs that still knew how to finish.

Two follow-up findings mattered more than context wipes. First, running a 100% blind read-only fresh-eyes audit with the same Opus model and pasting its report into the untouched stuck chat solved 5/6 locked-in states versus 0/6 when the stuck agent audited itself (`p = 0.0152`), though false positives poisoned other runs and Flash auditors collapsed. Second, an earlier draft of this post cited Nov 30 oracle-hint runs (75% to 93% solves) as evidence that clean failing-check descriptions break stalls. A Dec 16 blind audit caught that 14 of those 16 hints leaked the fix itself, so I rewrote this writeup around what survives clean inspection.

<div class="note-block">
  <strong>Small-N caveat:</strong> The counterfactual batches below come from 2 to 3 stateful Terminal-Bench 4 tasks per model, with repeated branches from saved source runs rather than independent tasks. Models and feedback protocols are never pooled. Every solve rate uses strict assigned intention-to-treat (ITT) counts: tool or grader errors stay in the denominator as failures, and fixing files without submitting is reported separately from submitted solves.
</div>

## Why context wipes backfire

I started with an 889-branch state-recomposition sweep across 48 judge-flagged stall states from 20 tasks, testing 18 context-editing and rollback variants against simply continuing from the saved state. None of the 18 interventions beat plain continuation (34.4%). Summarizing the prior conversation reduced solves by 9.8 percentage points (95% CI [-19.2, -1.1]), and stripping reasoning traces reduced solves by 17.7 percentage points (95% CI [-31.9, -5.3]). Inspecting the 48 judge-flagged checkpoints also turned up a basic headroom problem: 37 of 48 (77%) had no real recovery headroom, because 14 were unsolvable ceiling states (0% solved across pre-stall resamples and every branch arm) and 23 were early-origin states (mostly under-committed runs where continuing already solved 59%), leaving only 11 of 48 genuinely recoverable stalls.

Next, I ran controlled Keep vs. Flush pairings on verified post-submission failures across three models, keeping the workspace files and runtime state identical while clearing chat history on the Flush arm. Instead of a uniform win, clearing chat reversed sign across models depending on how each model reacted to failure:

- **Claude Haiku 5.5 surrendered early unless flushed.** Across 8 paired blocks, keeping chat solved 0/32 because Haiku gave up quickly once it saw a failed submission. Flushing chat reached 4/32 submitted solves (`p = 0.1132`) and 6/32 passing workspaces including 2 unsubmitted passes (`p = 0.0242`), while costing 1.4x to 7.1x as much as keeping chat.
- **DeepSeek V4.1 Flash broke when flushed after overwriting starter code.** On checkpoints where starter code had been overwritten (`mvcc-lsm-compaction` 4/4 vs 0/4; `embedding-drift-monitor` rollout 0, 3/4 vs 0/4), keeping chat solved 7/8 while plain flushing dropped to 0/8 (`p = 0.0286` on `mvcc-lsm-compaction`). Restoring 618 tokens of overwritten starter code recovered 3/4 on `mvcc-lsm-compaction` versus 0/4 with a length-matched placebo (`p = 0.1429`), yet pasting 4,975 tokens of overwritten source on `embedding-drift-monitor` (rollout 0) still solved 0/4. On the other two checkpoints in that batch where starter code was still available or absent, flushing fared better: `embedding-drift-monitor` rollout 2 (which had a `/tmp` backup) solved 0/4 Keep vs 1/4 Flush, and `sound` (no editable starter code) solved 0/4 Keep vs 2/4 Flush ITT.
- **Claude Opus 5.5 tied on Flush and lost to heavy wipes.** On pairings after failed submit #1 (`mvcc-lsm-compaction`, `fin-saccr-rwa`, `session-window-debug`), Opus (`effort="medium"`) tied between Keep (11/18) and Flush (10/18, `p = 1.0`) with zero premature surrenders across 36 branches. In a follow-up batch on `session-window-debug` and `heat-pump-warranty`, wiping chat down to mechanical file and command facts solved 1/9 (11.1%) at $1.47 and 30.4 steps, worse and twice as expensive as keeping the stuck chat (6/15 = 40.0%, $0.74, 11.7 steps). Blind surgical rewinding right before the first wrong turn also trailed keeping chat: 3/12 (25.0%, or 2/10 excluding one late cut) on Opus and 2/24 (8.3%, or 2/20 excluding one late cut) on Flash.

<figure>
  <img src="/assets/img/post1/fig1_keep_vs_flush_reversal.svg" alt="Two-panel chart showing the cross-model Keep vs. Flush reversal on Terminal-Bench 4 (Haiku Keep 0/32 vs Flush 4/32 submitted and 6/32 passing at 1.4x to 7.1x cost; Flash overwritten-starter checkpoints Keep 7/8 vs Flush 0/8; Opus Keep 11/18 vs Flush 10/18) alongside the 889-branch state-recomposition sweep where 0/18 interventions beat Continue (34.4%), resetting history hurt -7.3 pp, summarizing hurt -9.8 pp, and stripping reasoning hurt -17.7 pp." />
  <figcaption><strong>Figure 1.</strong> Left: paired Keep vs. Flush solve rates reverse across models on Terminal-Bench 4 (strict assigned ITT denominators; Haiku Flush reached 4/32 submitted and 6/32 passing workspaces vs Keep 0/32 from premature surrender at 1.4x to 7.1x cost, Flash dropped from 7/8 Keep to 0/8 Flush on overwritten-starter checkpoints, and Opus tied 11/18 vs 10/18 with 0/36 surrenders). Right: in the earlier 889-branch sweep across 48 judge-flagged stalls (20 tasks), every history-rewrite arm trailed continuing (34.4%), with cluster-bootstrapped drops for resetting history (-7.3 pp), summarizing chat (-9.8 pp), and stripping reasoning (-17.7 pp).</figcaption>
</figure>

## Fresh-eyes auditing without hidden tests

If a stuck worker still has useful context in its chat, why does it keep repeating the wrong assumption? To test whether an unanchored second look could break lock-in without hidden tests, I ran a 100% blind comparison on two locked-in Opus states (`session-window-debug r02` and `heat-pump-warranty r01`) where continuing solved 0/6:

1. **Same-chat self-audit.** Ask the stuck worker to audit its workspace against the task specification inside its existing conversation.
2. **Fresh-eyes blind auditor.** Launch a fresh read-only Opus instance with zero prior chat and zero hidden tests, let it inspect the workspace against the task spec, and paste its report verbatim into the untouched stuck worker's chat.

Self-auditing inside the stuck chat solved 0/6 ($1.03 average), because the worker defended the choices already sitting in its history. Pasting the fresh read-only audit into that exact same stuck chat solved 5/6 (83.3%, `p = 0.0152`, $0.52 worker spend plus $0.79 audit spend). On `session-window-debug r02`, the blind auditor wrote a concrete default-caller reproduction command (`EventSource(Clock())`), and pasting that report solved 3/3.

<figure>
  <img src="/assets/img/post1/fig2_blind_auditor_and_failures.svg" alt="Two-panel chart. Left compares Opus 5.5 locked-in states (Keep 0/6, same-chat self-audit 0/6, fresh blind auditor 5/6, p = 0.0152) against low-recall states where false positives poisoned the worker (Keep 2/5 vs fresh blind auditor 0/6). Right shows read-only fresh-start blind auditor true-bug recall: Opus 17/19 (89.5%) versus DeepSeek V4.1 Flash 2/11 (18.2%) with 11 false positives and 2/6 hitting the 60-step cap." />
  <figcaption><strong>Figure 2.</strong> Left: on locked-in Opus states (baseline Keep 0/6), same-chat self-audit solved 0/6 while pasting a fresh read-only audit into the untouched stuck chat solved 5/6 (<code>p = 0.0152</code>). On two other <code>session-window-debug</code> states where the auditor missed both bugs and emitted false positives, solves dropped from 2/5 to 0/6 (5/12 overall across all four states). Right: read-only fresh-start audit recall separates Opus (17/19, 89.5%) from Flash (2/11, 18.2%, with 11 false positives and 2/6 runs timing out at 60 steps).</figcaption>
</figure>

Three concrete failure modes showed up right away and stopped blind auditing from being a drop-in fix:

1. **Audit poisoning.** On two other `session-window-debug` states (`r00` and `r03`), the Opus auditor missed both real bugs (0/2 recall), emitted 5 false positives, and certified the buggy `events.py` file as `"Verified passing"`. Pasting that report dropped worker solves from 2/5 (40.0%) baseline to 0/6 (0.0%). Across all four tested Opus states, blind auditing scored 5/12 (41.7%) versus 2/11 on Keep.
2. **Weak-auditor collapse.** Running the exact same read-only audit with DeepSeek V4.1 Flash achieved only 2/11 (18.2%) true-bug recall, 0/6 complete states, and 11 false positives. Two of six runs hit the 60-step cap without emitting any report, and one triggered a real bug at step 38 before talking itself out of reporting it.
3. **Append-only database lock-in.** On `production-planning r00`, the task uses an append-only database with no `DELETE`. Once the agent committed bad rows before submit #1, later retries stayed blocked (1/4 after submit #1, 0/2 late) until the runtime database snapshot itself was rolled back before the bad write.

## Catching my own hint leak

Outcome-only evals cannot separate bad file edits, mutated runtime state, and polluted chat history. Following work like [Executable Prefix Values](https://arxiv.org/abs/2610.17633), [AgentRewind](https://arxiv.org/abs/2608.14380), [Fork-and-Flush](https://arxiv.org/abs/2610.07447), Daytona's [Snapshots as Search States](https://www.daytona.io/), and [Pakhomov and Nijkamp](https://arxiv.org/abs/2611.05650), my harness snapshots workspace files (`W`), database and runtime state (`R`), and serialized chat history (`H`) at every step, with graders outside the container and restore-equivalence checks on every task.

On Nov 30, I ran privileged oracle upper bounds inside that harness to ask whether stuck chats could still recover once told what failed. Injecting failing-check hints into the untouched stuck chat jumped solves to 14/15 (93.3%) on Opus, 21/24 (87.5%) on Flash after submit #1, and 9/12 (75.0%) on Flash after submit #2 at up to 261K context tokens. Injecting winning-approach summaries before the first wrong turn solved 11/12 on Opus and 21/24 on Flash. In the first version of this post, I treated those failing-check runs as clean verification signal.

On Dec 16, I ran a blind two-rater leakage audit (Codex and Claude raters independently scoring all 20 unique hints from those runs, with 100% inter-rater agreement across all 20 hints on the level >= 2 threshold, meaning a hint implied or directly stated the fix). The 20 hints broke down cleanly: all 5 winning-approach hints (5/5, 100%, with 80.0% rated level 3 direct giveaways) and 9 of 11 failing-check descriptions (81.8%, with 31.8% of ratings scored as level 3 direct giveaways) leaked the fix rather than stating a bare failure symptom, alongside 4 explicit root-cause pointers (4/4, 100% direct giveaways by design). Those Nov 30 oracle numbers still establish one narrow mechanical fact: even a 261K-token stuck conversation is not dead weight, because the model can still patch the repo in a few steps once handed an answer. They do not prove that non-leaky failing examples alone unstick an agent, so I treat them strictly as leaky upper bounds rather than clean verification evidence.

<figure>
  <img src="/assets/img/post1/fig3_harness_and_leak_audit.svg" alt="Two-panel figure. Left shows the matched (W, R, H) step-checkpoint replay harness and append-only database lock-in on production-planning. Right shows the Dec 16 blind two-rater leakage audit of Nov 30 oracle hints: 5/5 (100%) winning-approach hints and 9/11 (81.8%) failing-check hints leaked the fix (level >= 2, implying or stating the fix; 31.8% direct giveaways on failing checks, 100% inter-rater agreement across all 20 hints), disqualifying them as leak-free verification." />
  <figcaption><strong>Figure 3.</strong> Left: every step snapshots workspace files (<code>W</code>), runtime/database state (<code>R</code>), and serialized chat (<code>H</code>) so branches isolate rollback vs. feedback cleanly, while exposing append-only database lock-in on <code>production-planning</code> where bad rows persist until <code>R</code> is restored. Right: the Dec 16 blind audit (Codex + Claude raters, 100% agreement across all 20 hints on level >= 2 fix leakage) caught fix leakage in 5/5 winning-approach hints and 9/11 failing-check hints (plus 4/4 explicit root-cause pointers by design), meaning the Nov 30 oracle arms (14/15, 21/24, 9/12) only show a 261K-token chat can execute a leaked fix, not that clean failing checks unstick it.</figcaption>
</figure>

## Checks before resetting context

Before adding a context wiper, compactor, or second-opinion agent to a coding harness, four operational checks save a lot of wasted runs. First, test Keep vs. Flush per model before assuming long context hurts, because wiping helps models that surrender early (Haiku) while damaging models that rely on earlier exploration (Flash). Second, avoid lossy chat summaries and reasoning strips, both of which actively degraded solve rates across 889 branches. Third, require any fresh-eyes auditor to attach a concrete failing reproduction command and forbid it from stamping modules `"Verified passing"`, since a false clean bill of health can turn a recoverable run into a 0/6 wipeout. Fourth, run a blind leak audit on any diagnostic oracle prompt before crediting the gain to failure feedback.

Two companion forensic notes from the same logs document [how a 12KB parser bug faked 936 runs](/notes/12kb-bug-faked-936-agent-runs/) and [how my earliest rewind win turned out to be a 1-line prompt artifact](/notes/rewind-win-was-a-fake-prompt/).

<details>
  <summary>Reconciled raw counts (strict assigned ITT, unpooled)</summary>

| Cohort / Model | Checkpoint / Slice | Arm | Type | Solves (ITT) | Avg Cost | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| State-recomposition sweep | 48 judge-flagged stalls (20 tasks) | Continue baseline | Blind | `34.4%` (`889` branches) | n/a | 0/18 arms beat Continue; only 11/48 had headroom |
| State-recomposition sweep | 48 judge-flagged stalls | Summary history | Blind | `-9.8 pp` vs Continue | n/a | 95% CI `[-19.2, -1.1]` |
| State-recomposition sweep | 48 judge-flagged stalls | Strip reasoning | Blind | `-17.7 pp` vs Continue | n/a | 95% CI `[-31.9, -5.3]` |
| Claude Haiku 5.5 | 8 paired blocks | `keep_fail` vs `flush_fail` | Blind | `0/32` vs `4/32` sub | `1.4x-7.1x` on Flush | `6/32` Flush passing incl. 2 unsubmitted (`p = 0.0242`) |
| DeepSeek V4.1 Flash | Overwritten starter (`mvcc`, `embed r00`) | `keep_fail` vs `flush_fail` | Blind | `7/8` vs `0/8` | `$0.14` vs `$0.35` | `mvcc` `4/4` vs `0/4` (`p = 0.0286`); `embed` 4,975-tok rescue `0/4`; non-overwritten `embed r02` `0/4` vs `1/4`, `sound` `0/4` vs `2/4` |
| Claude Opus 5.5 (`med`) | `post1` (`mvcc`, `saccr`, `sw`) | Keep vs Flush | Blind | `11/18` vs `10/18` | `$0.51` vs `$0.80` | `p = 1.0`, `0/36` premature surrenders |
| Claude Opus 5.5 (`med`) | `C0` wipe (`sw`, `hp`) | `clean_facts_b1` | Blind | `1/9` (`11.1%`) | `$1.47` | `30.4` avg steps (`sw 0/6`, `hp 1/3`) |
| Claude Opus 5.5 (`med`) | `t_diverge` (`sw`, `hp`) | `b4_surgical_rewind` | Blind | `3/12` (`25.0%`) | `$0.78` | Excl. 1 late cut: `2/10` (`20.0%`) |
| Claude Opus 5.5 (`med`) | `t_post1` (`sw`, `hp`) | `keep_base` | Blind | `6/15` (`40.0%`) | `$0.74` | `11.7` avg steps (`sw 2/8`, `hp 4/7`) |
| Claude Opus 5.5 (`med`) | Locked-in (`sw r02`, `hp r01`) | `blind_self_audit_keep` | Blind | `0/6` (`0.0%`) | `$1.03` | Same audit prompt inside stuck chat `H` |
| Claude Opus 5.5 (`med`) | Locked-in (`sw r02`, `hp r01`) | `blind_auditor_keep` | Blind | `5/6` (`83.3%`) | `$0.52` + `$0.79` | Fisher vs self & keep: `p = 0.0152` |
| Claude Opus 5.5 (`med`) | Low-recall (`sw r00`, `r03`) | `blind_auditor_keep` | Blind | `0/6` (`0.0%`) | `$0.56` | Poisoned by 5 FPs + `"Verified passing"` (vs Keep `2/5`) |
| DeepSeek V4.1 Flash | `t_diverge` (`eb`, `pr`, `sw`) | `b4_surgical_rewind` | Blind | `2/24` (`8.3%`) | `$0.31` | Excl. 1 late cut: `2/20` (`10.0%`) |
| DeepSeek V4.1 Flash | `t_post1` (`eb`, `pr`, `sw`) | `keep_base` | Blind | `3/24` (`12.5%`) | `$0.12` | Incl. 8 reused `embed` cells |
| DeepSeek V4.1 Flash | `t_late` (<=261K tok) | `keep_late` | Blind | `0/12` (`0.0%`) | `$0.12` | Protocol-stratified (`embed`, `pr+sw`) |
| Claude Opus 5.5 (`med`) | `t_post1` (`sw`, `hp`) | `verif_oracle_b2` | Oracle (leaky) | `14/15` (`93.3%`) | `$0.27` | Dec 16 audit: 9/11 check hints leaked fix |
| Claude Opus 5.5 (`med`) | `t_diverge` (`sw`, `hp`) | `b3_approach_diff` | Oracle (leaky) | `11/12` (`91.7%`) | `$0.31` | Dec 16 audit: 5/5 approach hints leaked fix |
| DeepSeek V4.1 Flash | `t_post1` (`eb`, `pr`, `sw`) | `verif_oracle_b2` | Oracle (leaky) | `21/24` (`87.5%`) | `$0.10` | Dec 16 audit: 9/11 check hints leaked fix |
| DeepSeek V4.1 Flash | `t_diverge` (`eb`, `pr`, `sw`) | `b3_approach_diff` | Oracle (leaky) | `21/24` (`87.5%`) | `$0.18` | Dec 16 audit: 5/5 approach hints leaked fix |
| DeepSeek V4.1 Flash | `t_late` (<=261K tok) | `verif_oracle_late` | Oracle (leaky) | `9/12` (`75.0%`) | `$0.07` | Dec 16 audit: shows 261K chat can execute leaked fix |

</details>

## References

- Shen et al., [*Executable Prefix Values for Locating Agent Failures*](https://arxiv.org/abs/2610.17633) (arXiv:2610.17633)
- [*AgentRewind: Recoverable Execution for Long-Horizon LLM Agents*](https://arxiv.org/abs/2608.14380) (arXiv:2608.14380)
- [*Fork-and-Flush: Escaping Idea Basins in Autoresearch Agents*](https://arxiv.org/abs/2610.07447) (arXiv:2610.07447)
- Pakhomov and Nijkamp, [*Attributing Agent Failures to Their History Needs an Executed Counterfactual: Toward a Reporting Standard*](https://arxiv.org/abs/2611.05650) (arXiv:2611.05650)
- Daytona, [*Searching Over Sandbox States for Coding Agents*](https://www.daytona.io/)
