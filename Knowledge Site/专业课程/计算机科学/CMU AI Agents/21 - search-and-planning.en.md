---
slug: "21-search-and-planning"
title: "Search, World Models, and Structured Planning for AI Agents"
summary: "Why classical tree search and AlphaGo-style self-play struggle to transfer to LLMs, where environment-grounded search and world models (WebDreamer, Code World Models) actually help, and how recursive delegation and DAG planner-executors reframe search as parallel task decomposition."
updatedAt: "2026-12-26"
content_type: "video-course"
tags:
  - "ai-agents"
  - "search"
  - "planning"
  - "world-models"
  - "multi-agent"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 21. Search and Planning"
    url: "https://www.youtube.com/watch?v=ynZna2zE-Dk"
    author: "Jing Yu Koh"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 course site"
    url: "https://cmu-agents.com"
---

## Why structured search is both appealing and stubbornly hard

Lecture 20 covered trajectory-level scaling — running whole attempts and picking or refining among them. This guest lecture by Jing Yu Koh (JY Koh) moves inside a single run to **structured search and planning**: maintaining a frontier of partial states, deciding which branch to expand, predicting the consequences of actions before committing to them, and decomposing tasks into structured execution graphs.

The speaker opens with an unusually candid thesis: **classical search does not work very well for LLMs in general**, and is not a core component of most frontier models today. Yet studying *why* it breaks — and *where* it actually pays off — reveals three ideas that directly shape modern agents:

1. **Environment-grounded search**: search becomes far more useful when a real verifier or environment supplies feedback, though real-world actions introduce side effects, latency, and irreversibility.
2. **World models**: simulating the next state before acting avoids irreversible mistakes — at least over short lookahead horizons before prediction errors compound.
3. **Structured decomposition and parallelism**: reframing search nodes as recursive code/sub-agent calls or dependency-graph (DAG) tasks unlocks parallel speedups whenever the problem's critical path allows it.

## Timeline

| Time | Topic |
| --- | --- |
| 0:00 | Opening thesis: why search is appealing yet rarely central in frontier LLMs, and lecture roadmap |
| 4:34 | Classical search recap: DFS (LIFO), BFS (FIFO), MCTS, expert iteration, and AlphaGo Zero self-play |
| 10:19 | Why the AlphaGo Zero loop fails to transfer cleanly to LLMs and agents |
| 11:32 | Search for LLMs: Tree of Thoughts on Game of 24 and Graph of Thoughts with aggregation |
| 20:04 | Stream of Search: linearizing search and backtracking into token space via expert iteration and RL |
| 27:05 | Environment-grounded search: DeepSeek-Prover with Lean, LATS, and web/computer-use tree search |
| 32:26 | Real-world bottlenecks of grounded search: side effects, latency, and irreversible actions |
| 35:38 | World models: VizDoom, RAP, WebDreamer (1-step gain vs. multi-step drift), and Code World Models |
| 53:18 | Recursive decomposition: RLM (prompt as Python variable) and RL-trained async sub-agent delegation |
| 59:52 | DAG planner-executors for computer use and Git worktrees, critical-path bounds, and swarms vs. graphs |

## Classical search and why AlphaGo Zero does not directly transfer

### From chess trees to AlphaGo Zero

Search has powered AI milestones for seven decades:

- **1950s–1960s**: early chess programs, Dijkstra's algorithm, and A* for shortest-path search in graphs and trees.
- **1970s–1990s**: minimax with **alpha-beta pruning**, making huge chess trees tractable and culminating in beating world champion Garry Kasparov in 1997.
- **2010s**: combining neural networks with search in **AlphaGo / AlphaGo Zero** (2017) to surpass top human Go players (including Lee Sedol).
- **2020s**: attempting to bring inference-time search to LLMs and agents.

At the core of every search algorithm is a **frontier** — the set of partial states waiting to be expanded:

- **Depth-First Search (DFS)** pops from the frontier in **LIFO** (last-in, first-out) order, plunging deep down one branch to leaf nodes before exploring siblings (e.g., $A \to B \to D$ before visiting $E$ or $C$).
- **Breadth-First Search (BFS)** pops in **FIFO** (first-in, first-out) order, expanding every node at the current level before going deeper. In LLM search, BFS (and its top-$k$ beam variant) is more common.
- **Monte Carlo Tree Search (MCTS)** samples candidate actions from a root state (e.g., a board configuration), picks a branch, rolls out until a terminal outcome (win/loss or value estimate), backs up the estimated action values, and repeats across branches — trading more samples for sharper value estimates.

A powerful companion idea is **expert iteration**: run an expensive search procedure to discover the best action at each state, then **train the policy network back on those search decisions**. Paired with two-player zero-sum **self-play**, AlphaGo Zero bootstrapped superhuman play from scratch without human game data.

### Why that self-play search loop breaks for LLMs

When the lecturer asks why the AlphaGo Zero loop has not reproduced the same breakthrough for language models and agents, four structural differences stand out:

| Dimension | Board games (Chess / Go) | LLMs and AI agents |
| --- | --- | --- |
| Game structure | Two-player zero-sum games with game-theoretic equilibria | Open-ended tasks; language is generally not zero-sum |
| State & simulator | Compact board state; cheap, fast, deterministic simulator | Massive states (repos, web pages); slow, expensive rollouts |
| Action space | Small set of discrete legal moves | Vocabulary of hundreds of thousands of tokens over long sequences |
| Intermediate value | Clear rules and strong win/loss signal | Hard to judge whether an intermediate step or token is good |

> **Key takeaway**: Classical self-play tree search (AlphaGo Zero) relies on compact states, cheap deterministic simulators, small legal move sets, and zero-sum objectives — none of which hold cleanly for general LLM agents.

## Search for LLMs without a real environment

Despite those obstacles, three influential papers explored explicit search over language-model reasoning — mostly on structured toy benchmarks like the **Game of 24** (Countdown: combine four given numbers exactly once with arithmetic to make 24).

### Tree of Thoughts (ToT)

Using `1, 3, 4, 6` as the starting state, **Tree of Thoughts (2023)** runs an explicit BFS / beam search where LLMs play two roles:

1. **Proposer LLM**: suggests candidate next operations from the current state — e.g., $1 + 3 = 4$ leaving `(4, 4, 6)` (a dead end), versus $\dfrac{3}{4} = 0.75$ leaving `(1, 0.75, 6)`.
2. **Evaluator LLM** (same model, different prompt): scores each resulting state (e.g., `0` for dead ends, `1` or `0.5` for promising states).
3. **Beam pruning**: keep the top-$k$ states at each depth and expand again until reaching a solution — here $1 - 0.75 = 0.25$, then $\dfrac{6}{0.25} = 24$, yielding:

$$
\frac{6}{1 - \frac{3}{4}} = 24
$$

On Game of 24, ToT with breadth 5 jumped from roughly **$9\%$** (Chain-of-Thought baseline on a pre-reasoning model — which the speaker flags as a weak baseline) to **$74\%$**.

### Graph of Thoughts (GoT)

**Graph of Thoughts** adds an **aggregation operator** so a node can merge outputs from multiple parent nodes, turning the search tree into a graph. On list sorting (splitting a list in half, sorting each half, then merging), Tree of Thoughts failed completely because the required depth exceeded its budget, whereas GoT completed the task with roughly **$38\%$** error — still far from practical sorting, but demonstrating that decomposition plus aggregation solves problems pure trees cannot.

### Stream of Search (SoS): putting search inside token space

Both ToT and GoT require an external Python harness looping over LLM calls. **Stream of Search** eliminates the external scaffold by **encoding the entire search trace — states, operations (e.g., `4 * 6`), dead ends, and explicit backtracking (e.g., returning to node `000`) — as one continuous stream of text**. Once trained, sampling tokens *is* running search.

Training proceeds in two stages on a $250\text{M}$-parameter model:

1. **Expert iteration**: run classical BFS/DFS to generate $500{,}000$ synthetic Game of 24 traces, filter to traces that eventually succeed, and **crucially retain failed branches that the trace backtracked from** so the model learns how to recognize dead ends and backtrack.
2. **Reinforcement learning**: reward traces that find a valid solution, with higher reward for reaching the answer in fewer steps (penalizing wasteful expansions).

Training on Stream of Search traces **more than doubled accuracy** compared to training only on optimal shortest paths (with no search), and the RL stage pushed performance higher still.

In Q&A, the speaker connects this to recent history: three years ago, many speculated OpenAI's o1 used explicit MCTS. Instead, frontier reasoning models (o1, DeepSeek-R1) converged on generating sequential reasoning tokens trained with RL — essentially a much more general form of Stream of Search that works beyond narrow toy puzzles like Game of 24.

## Environment-grounded search

Pure-text search lacks an external world that pushes back. **Environment-grounded search** — the only form of explicit search the speaker considers genuinely effective for language models today — queries a real environment or verifier at intermediate states to get rich feedback.

### Formal verifiers and web tree search

- **DeepSeek-Prover**: runs MCTS over partial math proofs during training. From an incomplete proof, the model proposes a few continuation lines and passes them to the **Lean** formal verifier; the number of new proof states accepted by Lean provides a ground-truth reward guiding search.
- **LATS (Language Agent Tree Search)** and **Tree Search for Language Model Agents** (JY Koh et al.): apply tree search directly to interactive agent environments such as web navigation. For instance, when booking a hotel from a search-results page, the agent branches by opening Hotel A and Hotel B, compares what it discovers, and backtracks (e.g., via the browser Back button) to pursue the better option.

In JY Koh's web-navigation experiments, assuming backtracking is possible, adding inference-time tree search delivered a **$30\%$ to $40\%$ relative improvement** over the exact same base model without search.

### Three reasons grounded search breaks in the real world

| Bottleneck | Concrete example from the lecture | Why it breaks search |
| --- | --- | --- |
| **Real-world side effects** | Searching 100 candidate flights on Google Flights from Pittsburgh to San Diego | The site interprets traffic as surging demand and alters dynamic pricing — exploration changes the world |
| **High latency** | Real web pages, OS actions, or code execution | Unlike near-instant arithmetic in Game of 24, every node expansion and backtrack adds real wall-clock delay |
| **Irreversible actions** | Submitting an order on an Amazon checkout form, then clicking Back | The browser UI returns to the form, but the backend database has already committed the purchase — backtracking fails to restore true state |

Coding/SWE environments are occasionally more forgiving because local sandboxes can be reset offline, whereas computer use and physical robotics rarely permit true backtracking.

> **Pitfall**: Environment-grounded search delivers real gains ($30\%$–$40\%$ relative boost on web navigation when backtracking works), but real environments bring side effects, latency, and irreversible actions.

> **Architecture comparison: pure LLM search versus environment-grounded search**
>
> | Dimension | Pure LLM search | Environment-grounded search |
> | --- | --- | --- |
> | State | Text and reasoning tokens | Real web pages, repositories or desktops |
> | Strength | Fast, side-effect free, easy to backtrack | Real feedback that verifies the final result |
> | Cost | Works on toy tasks; limited transfer to real work | High latency, side effects and irreversible actions |
> | More practical form | Train it into sequential reasoning | Combine with structured decomposition, world models or backtrackable subtasks |

## World models: searching without touching the real world

If acting in the real world is slow, risky, or irreversible, the natural alternative — long studied in robotics — is a **world model**: given the current state $s_t$ and a candidate action $a_t$, predict the next state $\hat{s}_{t+1}$ (and optionally a reward or value score) **without executing $a_t$ in the real environment**.

An early milestone was *World Models* (NeurIPS 2018), which trained generative RNNs to predict future visual frames in VizDoom given left/right controls. Modern agent work adapts this idea across three state representations:

| Representation | Representative works | How it works | Strength & weakness |
| --- | --- | --- | --- |
| **Natural-language state descriptions** | RAP, WebDreamer | Prompt an LLM to describe what page or state will appear after an action, then score predictions | Lightweight and works with off-the-shelf LLMs, but **drifts rapidly** beyond 1-step lookahead |
| **Structured execution state (JSON)** | Code World Models (Meta FAIR) | Train a model to predict the post-execution program state (e.g., variable `n = 0` in Python) without running code | Captures execution dynamics; world-modeling loss even improves the base coding model itself |
| **Executable symbolic program** | Program / transition-function world models | Have an LLM write a Python function `(state, action) -> (next_state, reward)` approximating world rules | Can generalize systematically when mechanics fit code, but brittle (one wrong rule corrupts all future steps) and ill-suited to real-world physics |

### Case study: WebDreamer and the 1-step lookahead sweet spot

Suppose a web agent starts on a storefront with the goal *"find the cheapest 512 GB disk in data storage."* It proposes three candidate actions:

1. Click **Office Products** $\to$ world model predicts office subcategories (score: `0.4`).
2. Click **Electronics** $\to$ world model predicts computers & accessories leading to data storage (score: `0.8`).
3. Type **"disk"** in the search bar $\to$ world model predicts a search results page (score: `0.1`).

In WebDreamer, the **exact same LLM (GPT-4o)** serves as both the policy and the world model, simply prompted differently. It imagines all three outcomes, ranks them, and executes **only the top-scoring action** in the real browser — never touching the real site for discarded branches.

The empirical result reveals both the promise and the limit of current text world models:

- **1-step lookahead**: web navigation accuracy jumps from **$26\%$** (reactive agent, no world model) to **$37\%$** — essentially a "free win" at inference time without real-world side effects.
- **2- or 3-step rollouts** (conditioning the world model on its own predicted pages): performance **drops**, because imperfections in the predicted state compound rapidly across steps.

In Q&A, the speaker adds a helpful nuance on pixel versus text world models: for computer use and coding, predicting high-level semantic state ("a search results page appears") is usually enough without generating pixels, whereas in robotics and autonomous driving, visual/video world models (such as Transfusion, Google Genie, or Waymo's simulators) are much more important.

> **Key takeaway**: World models let agents look ahead without mutating the real world: 1-step imagination in WebDreamer raised success from $26\%$ to $37\%$, though multi-step rollouts quickly suffer compounding error drift.

## Structured decomposition and parallel planning

In the final part of the lecture, the focus shifts from sampling *competing* trajectories for one task to decomposing a task into **complementary subtasks** that can execute in parallel and merge at the end.

### Recursive Language Models (RLM)

**RLM** treats a massive input prompt not as raw tokens stuffed into one context window, but as an **external Python variable** inside a read-eval Python loop. The model writes code to inspect, filter, split, recursively invoke sub-calls (including deeper recursion for harder tasks and shallower recursion for easier ones), and recombine results.

- On **BrowseComp-Plus** (deep web research), even a depth-1 RLM beats baselines using context compaction and non-recursive prompting.
- On long-horizon prompts exceeding typical context windows (e.g., $32{,}000$-token tasks, transcribed as *LongPairs*), splitting and recombining via Python lets the model scan large codebases or delegate labeling judgments cleanly.

### RL-trained recursive delegation

While RLM is mostly prompted, a CMU follow-up (by Apurva Gandhi and collaborators, transcribed as *Rao* / *Raul*) uses **reinforcement learning** to train a shared policy model *when* to spawn sub-agents, *which* subtask and slice of context to delegate, and supports **asynchronous parallel calls**. Think of it as a search tree where **every node is a sub-agent** that can recursively spawn child sub-agents and aggregate their returns.

It outperforms single agents across long-context benchmarks (transcribed as *Wu Long*), web search, and TextCraft (a Minecraft crafting benchmark). Equally important is its **wall-clock timing lesson**:

- On **parallelizable tasks** (like TextCraft), async sub-agent trees dramatically cut wall-clock time.
- On **sequentially dependent tasks** (like the *DeepDive* web-search benchmark, where later queries depend on earlier findings), the tree becomes deep instead of wide, so multi-agent delegation actually takes **longer** than a single agent.

### Dependency-graph (DAG) planner-executors

Another family builds an explicit **directed acyclic graph (DAG)** of subtasks and dependencies upfront (e.g., trip planning $\to$ search flights, hotels, and weather in parallel) and dispatches workers accordingly:

- **Multi-Agent Computer Use** (JY Koh et al., transcribed as *Marco* / *Maku*): decomposes a computer-use task into a DAG and runs parallel sub-agents. An LLM manager **updates the graph on the fly** based on sub-agent feedback (for example, adding or removing nodes to retry a failed subtask). Across embarrassingly parallel long-horizon benchmarks, it raises success rates while reducing wall-clock time.
- **Multi-Agent Software Engineering** (CMU, transcribed as *Cade* / *Kate*): a central LLM manager partitions software engineering work across multiple coding sub-agents running in **Git worktrees**, then integrates their work with `git merge` and conflict resolution.

| Aspect | Computer-use DAG (e.g., Marco) | Coding DAG (e.g., Cade) |
| --- | --- | --- |
| Environment observability | Partially observable GUI / web state | Highly observable repository state in Git worktrees |
| Merging parallel outputs | Hard — no built-in merge primitive for browser/OS state | Leverages mature Git branching, merging, and conflict resolution |
| Core shared limit | Speedup is bounded by the task's **critical path** and merge quality | Same critical-path bound; bad task splits cause merge conflicts or lost work |

### Open questions from Q&A: credit assignment and swarms vs. graphs

1. **Training and credit assignment**: In the DAG frameworks above, the planner/manager was prompted rather than trained; in the RL-trained recursive delegation work, end-to-end RL simply broadcasts the **same final task reward to every sub-agent**, hoping noise cancels out across rollouts. Fine-grained credit assignment across sub-agents remains an open problem.
2. **Swarms vs. explicit dependency graphs**: Decentralized swarms (agents messaging each other without a manager) have less rigid structure and may win once future models are trained to cooperate. Today, however, models tend to do their own thing and struggle to coordinate in swarms, so **explicit graphs work better right now because collaboration is baked into the plan**.

## Takeaways

- Pure-LLM search (ToT, GoT, Stream of Search) proved that explicit search and backtracking boost reasoning on toy puzzles; frontier reasoning models (o1, R1) absorbed this insight into RL-trained sequential reasoning tokens.
- For complex agentic work, structured decomposition (RLM, RL-trained async delegation, DAG planner-executors) is often more practical than open-ended tree search — provided the task is parallelizable enough not to be bottlenecked by a long sequential critical path.

## Check your understanding

**1. Why hasn't AlphaGo Zero's self-play MCTS loop produced the same breakthrough for general LLM agents?**

> **Reference answer**: Four structural assumptions break down. First, Go is a two-player zero-sum game with strong game-theoretic equilibrium properties, whereas language and agent tasks are generally not zero-sum. Second, board states are compact and simulators are fast and deterministic, while agent rollouts (like coding or web interaction) are slow and expensive. Third, the action space explodes from a handful of board moves to hundreds of thousands of vocabulary tokens over long sequences. Fourth, it is difficult to tell whether an intermediate token or agent action is good.

**2. How does Stream of Search differ structurally from Tree of Thoughts, and why must its training data keep failed branches?**

> **Reference answer**: Tree of Thoughts relies on an external Python loop that repeatedly prompts an LLM to propose actions and score states, maintaining the frontier outside the model. Stream of Search linearizes the entire search process — states, operations, dead ends, and explicit backtracking — into a single text stream so search happens purely through token sampling. Keeping failed branches that the trace backtracked from (before eventually finding a valid answer) is essential because training only on optimal shortest paths never teaches the model how to detect a dead end and backtrack; Stream of Search more than doubled accuracy over optimal-path-only training.

**3. Why is environment-grounded tree search so hard to deploy on real web tasks like shopping or booking flights?**

> **Reference answer**: Three real-world issues intervene. First, exploration can cause external side effects — searching 100 flights on Google Flights can shift dynamic pricing. Second, real web/OS transitions incur heavy latency compared to instant math checks. Third, many actions are irreversible: submitting an Amazon checkout order writes to the backend database, so clicking the browser Back button visually returns to the form without undoing the order.

**4. In WebDreamer, why did 1-step world-model lookahead boost accuracy from $26\%$ to $37\%$ while 2- to 3-step lookahead made performance worse?**

> **Reference answer**: At 1 step, using GPT-4o (prompted as a text world model) to imagine the immediate page resulting from each candidate action is accurate enough to rank options and avoid bad clicks without touching the live site. When rolling out 2 or 3 steps — feeding the world model's own imperfect text predictions back in as the next state — small prediction errors compound rapidly ("drift"), causing multi-step rankings to degrade below 1-step lookahead.

**5. Why did RL-trained async sub-agent delegation speed up TextCraft dramatically yet run slower than a single agent on DeepDive web search?**

> **Reference answer**: Parallelism is bounded by the task's critical path. TextCraft contains independent crafting subtasks that sub-agents can execute concurrently in a wide tree, cutting wall-clock time. DeepDive web search has sequential dependencies where later sub-agents need results from earlier searches, producing a deep chain rather than a wide tree and adding coordination overhead without parallel speedup.

**6. According to the lecturer, why do explicit dependency graphs currently outperform decentralized agent swarms even though swarms are more flexible in principle?**

> **Reference answer**: Decentralized swarms let agents self-organize by messaging each other, which is more flexible in theory. However, current models are not well trained to collaborate — in practice, agents in a swarm tend to do their own thing rather than coordinate cleanly. An explicit dependency graph bakes the division of labor and handoffs into the task structure upfront, making collaboration reliable today until future models are trained specifically for swarm coordination.

## Connections

This lecture pairs directly with **Lecture 20** (moving from trajectory-level reranking to within-trajectory search and lookahead), builds on **Lecture 5** (planning and multi-agent coordination) and **Lecture 7** (computer-use agents, also taught by Jing Yu Koh), and revisits RL training tradeoffs from **Lecture 9–12**.
