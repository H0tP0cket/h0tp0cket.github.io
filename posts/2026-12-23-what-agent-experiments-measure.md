---
title: "What an agent experiment is really measuring"
slug: "what-agent-experiments-measure"
subtitle: "Three cases where checking the setup changed the conclusion"
summary: "A parser cutoff, an uneven message, and a frozen replay each changed how I interpreted an agent experiment. These cases suggest questions to ask, not a general law."
date: "2026-12-23"
---

Three times in my agent work, a clear-looking result changed when I checked what the experiment was actually measuring. In one case the data were wrong; in another, the two groups received different messages; in a third, an offline replay could not capture how an agent would respond to new feedback.

The hypothesis tying them together is simple: details of the measurement or environment can sometimes account for a result we might otherwise attribute to the agent. These examples do not tell us how often that happens or establish a general law. They are reasons to check the setup before drawing a broad conclusion.

## 1. An early warning that disappeared

I thought simple activity measures could predict whether a coding-agent run would fail before its first submission. An audit found a parser cutoff that dropped large tool calls, stopping-length bias, and oracle runs mixed into the data. After correcting these issues, the pre-submission predictors were no better than chance in this analysis. [Read the full audit](/notes/12kb-bug-faked-936-agent-runs/).

## 2. A rewind that also changed the prompt

Rewinding an agent initially looked helpful. But the rewind arm alone received a message saying work had been undone. When I removed that asymmetry, the apparent gap vanished in a small follow-up. Adding the message without rewinding also changed outcomes in that setup. The follow-ups were small and do not establish a general prompting trick. [Read the rewind study](/notes/rewind-win-was-a-fake-prompt/).

## 3. A replay that could not respond

Frozen offline replays suggested that spending a fixed budget on retesting would hurt noisy agent search: each retest displaced a new proposal. But a frozen trajectory cannot show how an agent changes its later proposals in response to retest feedback. In a small live pilot, the comparison reversed and retesting scored higher in those runs. The pilot covered four tasks and three seeds per arm, with wide intervals; it does not establish that retesting generally helps. [Read the replay and live comparison](/notes/offline-replays-reverse-live-agent-fixes/).

## What I take from this

Check the data pipeline and the timing of a signal. Keep the information given to comparison groups the same unless that difference is the intervention. And when using replay, ask which feedback loops it leaves out. A result that survives those checks is more useful, but these checks alone do not prove it will generalize.
