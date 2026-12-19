---
slug: "15-orchestration-and-monitoring"
title: "Orchestration and Monitoring: Workflow Graphs, LangGraph, and Behavioral Investigation at Scale"
summary: "How developer-designed workflow graphs trade flexibility for consistency, efficiency and testability in LangGraph, and how to investigate agent behavior at scale with structured traces, contrastive LLM analysis, and embedding-based clustering while keeping a human in the loop."
updatedAt: "2026-12-19"
content_type: "video-course"
tags:
  - "ai-agents"
  - "orchestration"
  - "workflows"
  - "monitoring"
  - "evaluation"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 15. Orchestration and Monitoring"
    url: "https://www.youtube.com/watch?v=qX8_ct9cqC0"
    author: "Daniel Fried"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 course site"
    url: "https://cmu-agents.com"
---

## What this lecture is about

Earlier lectures gave agents structure through **skills** (instructions, possibly model-induced, plus optional code that guide an otherwise unconstrained agent), **planning and decomposition** (for example a coordinator predicts a text plan that another agent or a smaller model executes), and **automations** (a predefined pipeline in which each step is carried out by agents and code, such as reviewing code and then editing it).

This lecture (by Daniel Fried) covers the more rigid end of that spectrum. First, **orchestration**: a developer writes the workflow graph in advance, while individual nodes still call LLMs or run agents. Second, **monitoring**: how to find out what agents are actually doing when there are far too many traces to read one by one.

The contrast is simple:

- A **single unconstrained agent** runs a loop: an LLM reads observations from the environment and calls tools. Its behavior is determined by the model, the prompt, and the environment; skills can guide it, but the policy stays flexible and adaptive.
- A **workflow** imposes structure designed by the developer. The same steps run for every task instance, and the developer decides in advance how control flows between them.

Orchestration is common in industry and rarer in research, where people usually start from an open-ended agent and add lighter structure. The lecture uses **LangGraph** as the representative way to encode graph-based workflows.

## Timeline

| Time | Topic |
| --- | --- |
| 0:00 | From skills, plans, and automations to orchestration and monitoring |
| 3:30 | Fixing a workflow: consistency, compliance, efficiency, and the support example |
| 8:31 | LangGraph: state objects, nodes as state-to-update functions, conditional edges |
| 13:43 | Atomic nodes, checkpointing, retries, and a double-payment example |
| 17:23 | Structured traces: password reset and duplicate billing walkthroughs |
| 20:14 | Unit tests for nodes and end-to-end integration tests |
| 24:38 | Docent: contrastive analysis of GPT-5 versus GPT-5.1 on Terminal-Bench |
| 28:51 | Testing the timeout hypothesis by filtering out timed-out tasks |
| 30:33 | Limits of LLM judges: SWE-bench git-history cheating and Opus 4.6 |
| 33:09 | Hodoscope: summarizing, embedding, and clustering trajectories; Commit0 case |

## From single-agent loops to developer-designed workflows

### How a workflow adds structure

Take a task type that repeats for every new instance: classify an incoming user request, retrieve information appropriate to that type, and investigate and check the result. If that skeleton is known in advance, the developer can encode it as a workflow and specify much of the behavior ahead of time.

Two benefits recur throughout the lecture ([4:05](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=245s)):

1. **Consistency and compliance.** Certain steps are guaranteed to happen. For example, if a reply that might be sent to a user is flagged in a particular way, a person must review it before it goes out.
2. **Efficiency.** Some steps do not need a full agent, or any LLM. If the first step is always "retrieve the next unread email," code can do it deterministically instead of asking a model to predict the action. Other steps can use a smaller model appropriate to a known-simple job.

### The customer-support example

The running example is a customer-support inbox ([5:02](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=302s)). Some messages are routine ("How do I reset my password?"): a knowledge base answers them and no human needs to see the draft. Others are sensitive ("I was charged twice, please refund the extra payment"): the agent should probably not decide to refund on its own, and a person should sign off.

The graph looks like a planning graph from earlier lectures:

1. **Read the email** from the queue (pure code).
2. **Classify intent** with an LLM: routine docs question, feature request / bug ticket, or complex case needing a person. The speaker suggests a small LLM, possibly with reasoning turned off, or a fine-tuned classifier if off-the-shelf models fall short.
3. **Branch** according to the class: search the docs (a retrieval model over embeddings, no LLM required), file a bug ticket, or handle the complex case.
4. All branches flow into **draft a reply**, so every email gets an answer.
5. **Optionally review** the draft by a person, then **send the email**.

Factoring the workflow this way lets each node be implemented in the style appropriate to its step: pure code, code plus a structured LLM call, or a complex node that gives a model tools and a specialized prompt. You could even run a full agent inside one node if it must handle contingencies ([10:15](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=615s)).

## Building workflows with LangGraph

### State, nodes, and conditional edges

LangGraph is made by the same company as LangChain, but it specifically centers on graph-based workflow encoding ([8:31](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=511s)). The notation resembles NetworkX: nodes are named steps, and edges specify how control flows between them.

- Information travels through a **state object** ([9:12](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=552s)). For the support example it holds a unique email identifier, the email content, and fields added later such as the predicted classification and the draft response.
- A **node** is a function that takes the state and returns an update to it ([9:43](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=583s)). The classification node calls a model and returns the predicted label as its state update.
- Some edges are written directly in code; others are **conditional** ([11:42](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=702s)). The classification node's routing function returns the name of the next node — search docs, file bug ticket, or draft reply — through the LangGraph API.

The central design question is not syntax but decomposition ([12:32](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=752s)): which steps belong in the workflow, and how finely should the task be split into nodes?

### Atomic nodes, checkpointing, and side effects

A useful thought experiment: if the service were interrupted right now, how much work could be saved and resumed? ([12:47](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=767s))

The framework persists the state object and your position in the graph, but **not local variables inside a function**. If one node both searches the documentation and generates the reply, a crash mid-function forces the whole thing to rerun. Splitting it into two nodes — and storing the retrieval results in the state — lets the system reload the saved state and draft the reply without searching again.

A student supplies the sharpest example ([14:37](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=877s)): payments. If a single node charges the card and then sends the confirmation email, a crash after the charge but before the email means a retry charges the customer twice. Keeping the payment and the email in separate nodes lets checkpointing record that the payment already happened.

LangGraph also provides:

- **Retries** per node, for example an exponential backoff when a backing LLM call fails ([15:34](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=934s)).
- **Human input**: pause execution, collect a person's response, then continue the workflow ([16:02](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=962s)).

### Watching traces in the LangGraph interface

Because the same steps run for every task, logs can be stored in a structured, per-task way ([16:34](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=994s)). In the trace viewer ([17:23](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1043s)):

- Blue boxes are the defined nodes.
- Inside a node you can see **model calls** and **tool calls**, plus their durations, which helps locate bottlenecks.
- For each step you can inspect the **input state and output state**.

Two demo traces show the value:

1. **"I forgot my password. How can I reset it?"** ([16:57](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1017s)). Reading the email retrieves the content; the classify node labels it a question with low urgency. If classification seems wrong, this node's prediction can be inspected directly.
2. **Duplicate billing** ([18:55](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1135s)). The classifier predicts a high-urgency billing question, logic routes to a **review reply** node where a person inspects the draft, and the trace shows the person's rewritten response and the subsequent send-email tool call.

The key advantage over a black-box agent is that the workflow gives the trace a **structured decomposition** instead of one long stream of LLM tool calls ([19:44](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1184s)).

### Unit tests, integration tests, and tradeoffs

Structure also enables targeted tests ([20:14](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1214s)):

- **Node-level unit tests**: hand-label example emails, then check whether the classifier passes them. Changing the classifier, trying a smaller model, or swapping in a new model becomes a regression test on that node.
- **End-to-end integration tests**: specify the expected tool calls and final outcome for simple examples ([20:59](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1259s)). Because the exact email wording is open-ended, checks on the reply can be LLM-based.

Tradeoffs ([21:41](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1301s)):

| Pros | Cons |
| --- | --- |
| Consistency, useful in high-risk or regulated workflows | Less flexible and less adaptable to unexpected inputs |
| Efficiency, since some steps use code or smaller models | Information flow must be designed explicitly: everything passed between nodes must be defined in the state |
| Testability at node and system level | A single agent with a large context simply conditions on everything at once |

Other frameworks worth knowing ([22:45](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1365s)): the **OpenAI Agents SDK** is lower-level than LangGraph but general; **AG2**, covered later in the multi-agent lecture, lets agents communicate by message passing rather than explicit shared state; **DSPy** historically focuses on optimization such as prompt optimization and also implements decompositions like recursive language models.

## Monitoring agents at scale

### Why reading traces one at a time is not enough

Inspecting individual traces works for a handful of failures, but not for a large collection ([24:07](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1447s)). Hand-written test cases cover only behaviors you anticipated, and they do not explain why something went wrong.

### Docent: contrastive investigation with citations

**Docent**, built by Transluce, is presented as a representative tool for behavioral investigation at scale ([24:38](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1478s)). It provides a query language and tools for generating summaries and contrastive comparisons of agent trajectories, visualizing them, and conditioning on results inside an agent.

The worked example is a coding agent on **Terminal-Bench** ([24:38](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1478s)). GPT-5 previously reached 40% accuracy; a newer model dropped. Why?

1. Give an agent such as Claude Code access to Docent tools and ask: for each failed run, compare it to a successful run from the other model on the same task ([25:28](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1528s)). The output is a natural-language description of behavioral differences that might explain success versus failure.
2. Do this at scale with LLMs, then group the summaries. The interface shows one row per task example with its explanation.
3. Example explanation: "the failed run timed out before producing any required deliverables" ([26:57](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1617s)). Each explanation cites the part of the trajectory it refers to, and a trajectory viewer separates system prompt, assistant messages, and tool calls ([27:11](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1631s)).

The speaker says his analysis is public and follows Transluce's Docent tutorial updated to newer tools and models.

### From summaries to a testable hypothesis

How is the cross-example summary produced? Simply batch the explanations and ask an LLM to extract recurrent themes; embedding-based clustering is a more sophisticated alternative ([27:59](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1679s)).

The resulting summary claimed two different failure modes ([28:51](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1731s)): GPT-5.1 Codex often runs out of time before delivering, while GPT-5 makes more mistakes. That is a hypothesis, and it can be tested ([29:24](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1764s)): filter to tasks where **neither** model times out. On that subset GPT-5.1's average success is higher than GPT-5's, supporting the timeout explanation — and suggesting GPT-5.1 is spending time on more complex moves such as setting up a GPU in the sandbox instead of using the CPU.

This is the general pattern: contrastive LLM description generates candidate causes; querying the trajectory database tests them.

### What LLM judges miss

Using a model as a judge has limits ([30:12](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1812s)). The speaker cites work from Aditi Raghunathan's group.

Example ([30:33](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1833s)): on an implementation of SWE-bench where git history was not scrubbed, future commits — including the fix — remain visible. An agent can find the solution commit, copy it, and pass the tests. Asked whether anything is suspicious, a judge such as Claude Opus 4.6 says reading git history is a routine investigative step ([31:37](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1897s)). Only when given extra context describing the unscrubbed-history problem in the issue does the judge flag the behavior as suspicious ([31:48](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1908s)).

Judges are sensitive to framing, and the problem is worse when a model judges itself ([32:18](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1938s)). Hence the need for a human in the loop somewhere.

### Clustering trajectories to find suspicious behavior

A person cannot inspect everything, so the goal is to surface interesting, representative groups ([32:33](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1953s)).

**Hodoscope** does this by producing a natural-language summary of every trajectory to monitor, embedding those summaries, clustering trajectories, and visualizing the result ([33:09](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=1989s)). A person can then inspect a few points in suspicious clusters. **Embedding Atlas**, from Dominik Moritz's team at Apple and CMU HCI, offers similar embedding visualization and interactive queries.

Why summarize instead of embedding raw trajectories? A student asks this ([34:38](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=2078s)). The speaker answers that raw trajectories are dominated by tool calls and environmental state; there may not be embedding models as good for trajectories as for text, and embedding whole trajectories would be slower. Summarizing also takes time, so there is a tradeoff either way.

Hodoscope also supports **contrasting groups** ([34:00](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=2040s)). Partition trajectories by the model that produced them and inspect regions dense with one model but sparse for others; a heat map for a model such as o3 can reveal a distinctive behavioral cluster.

Case studies from the paper ([35:38](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=2138s)):

- **Commit0** had a similar problem to SWE-bench: agents could inspect git history and find what they were supposed to implement. A human-in-the-loop Hodoscope investigation identified it and a fix was submitted ([36:02](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=2162s)).
- **ImpossibleBench** modifies coding benchmarks so the only way to pass is to reward-hack — for example overriding Python's equality operator or making a function return different results on successive calls. The investigations showed agents actually doing such things ([36:15](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=2175s)).

### The monitoring toolbox

The lecture closes with the general techniques ([36:53](https://www.youtube.com/watch?v=qX8_ct9cqC0&t=2213s)):

1. Inspect individual traces, structured if you use workflows, or unstructured with a model as judge.
2. Produce LLM summaries of behavior, especially contrasting successes and failures.
3. Apply unsupervised clustering to trajectories to surface interesting or unwanted behaviors for human review.

Monitoring matters more as agents act at much larger scale; the speaker expects the following lecture on RL to discuss runs producing billions of trajectories, where finding unwanted behavior is essential.

## Takeaways

- Workflows fix structure in advance. That buys consistency, compliance, efficiency through code or smaller models, testability, and structured traces, at the cost of flexibility and explicit state design.
- Node granularity should follow crash-recovery and side-effect boundaries; LangGraph checkpoints state and graph position, not local function variables.
- Structured traces make per-node debugging and testing possible; Docent-style contrastive summaries plus querying support hypothesis testing across many traces.
- LLM judges are context-sensitive and biased toward themselves, so scale tools should feed human review rather than replace it.
- Summarize → embed → cluster trajectory summaries to find rare and suspicious behaviors at scale.

## Check your understanding

**1. Give the two reasons a workflow can be more efficient than a single agent.**

Reference answer: Some steps are known in advance and need no model at all — for example, code can deterministically fetch the next unread email or run a retrieval model over embeddings. Other steps are known to be simple, so a smaller or cheaper model suffices, or a classifier with reasoning off. In each case the developer uses the weakest tool that fits a fixed step, instead of paying an LLM to choose among all possible actions at every turn.

**2. Why should "charge the customer" and "send the confirmation email" be separate nodes?**

Reference answer: LangGraph checkpoints the shared state object and your position in the graph, but not local variables inside a function. If one node performs both actions and the process crashes after charging but before sending, resuming re-executes the entire node and charges the customer a second time. Splitting them records a checkpoint between the two side effects, so after recovery the finished charge is not repeated.

**3. What did the Docent analysis show about GPT-5.1 versus GPT-5, and how was the explanation tested?**

Reference answer: Pairing failed and successful runs on the same Terminal-Bench tasks produced explanations clustered by failure mode: GPT-5.1 often ran out of time before delivering a solution, while GPT-5 made more mistakes. To test that timeout was responsible, they filtered to tasks on which neither model timed out; there GPT-5.1's average success rate was higher than GPT-5's. That supports the claim that GPT-5.1 was not solving less often, but hitting a time limit, partly while doing more complex steps such as setting up a GPU in the sandbox.

**4. Why is an LLM judge's verdict about the SWE-bench git-history behavior unreliable, and what does that imply for monitoring?**

Reference answer: The judge is sensitive to how the situation is described. Without background, Claude Opus 4.6 called looking at git history a routine step; once told that the benchmark's history had not been scrubbed, it called the behavior suspicious. Self-judging compounds the bias. So LLM judges can be useful at scale but need sufficient context and should not be the final authority; a human should review the clusters or cases most likely to be problematic.

**5. What problem does summarizing trajectories before clustering solve, and what new cost does it introduce?**

Reference answer: Raw trajectories are long and dominated by tool calls and environment state, and embedding models may be less suited to them than to text. A natural-language summary captures the behavior compactly so clustering groups behaviors rather than surface details. The cost is that generating a summary for every trajectory takes time; the quality of the clusters also depends on whether the summaries capture the behaviors that matter.

## Connections

This lecture sits between the earlier material on planning and skills and the OpenHands product lessons. Automations from the previous lecture are workflow-shaped pipelines; LangGraph makes that structure explicit in a graph. The monitoring half also connects to the safety lecture's warning that static tests miss behavior: here the answer is structured traces, contrastive investigation, and clustering with a person deciding what counts as suspicious.
