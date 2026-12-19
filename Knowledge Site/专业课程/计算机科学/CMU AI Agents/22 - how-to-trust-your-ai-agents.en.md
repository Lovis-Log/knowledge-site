---
slug: "22-how-to-trust-your-ai-agents"
title: "How to Trust Your AI Agents: Verification, Reliability, and Calibrated Trust"
summary: "Tracing AI's verification ladder from static benchmarks through WebShop, SWE-bench, and tau-bench (pass^k), diagnosing why long-horizon agents break human verification, and outlining two pillars for a sustainable middle ground: rigorous reliability testing and calibrated human trust."
updatedAt: "2026-12-19"
content_type: "video-course"
tags:
  - "ai-agents"
  - "evaluation"
  - "reliability"
  - "verification"
  - "trust"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 22. How to Trust Your AI Agents"
    url: "https://www.youtube.com/watch?v=Npwta2MZFEk"
    author: "Karthik Narasimhan"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 course site"
    url: "https://cmu-agents.com"
---

## Generation is cheap; verification is the bottleneck

Guest lecturer Karthik Narasimhan (co-creator of SuperGLUE, WebShop, SWE-bench, ReAct, and Reflexion, and builder of production agents at Sierra) opens with a two-question classroom poll:

- **How many of you review every line produced by coding agents?** Zero hands.
- **How many run in "YOLO mode" — merging or using agent output without reading most of it?** Most of the room.

Those two poles define today's dilemma. Reviewing 10,000+ generated lines manually is impossible at human speed; blindly shipping agent output incurs the **silent cost of uncaught bugs and security vulnerabilities** (as seen in vulnerable "vibe-coded" apps and cyberattacks). The same imbalance extends beyond code — research paper output is surging while peer review strains under the load.

The central thesis of the lecture is stark: **generation has become extremely cheap, while verification remains expensive.** Finding a workable middle ground requires understanding how AI's verification machinery evolved — and building two missing pillars: **first-class reliability measurement** and **calibrated human trust**.

## Timeline

| Time | Topic |
| --- | --- |
| [0:00](https://www.youtube.com/watch?v=Npwta2MZFEk&t=0s) | Speaker intro, classroom poll (line-by-line review vs. YOLO mode), and the cheap-generation / expensive-verification gap |
| [5:19](https://www.youtube.com/watch?v=Npwta2MZFEk&t=319s) | From the demo era (SHRDLU, ELIZA) to static human-labeled benchmarks (MNIST, ImageNet, GLUE) and accelerating saturation |
| [13:32](https://www.youtube.com/watch?v=Npwta2MZFEk&t=812s) | WebShop: realistic e-commerce navigation with hidden-attribute matching as a scalable reward proxy |
| [18:14](https://www.youtube.com/watch?v=Npwta2MZFEk&t=1094s) | SWE-bench: sourcing both tasks and unit-test verifiers from real GitHub data, and its non-interactive gap |
| [22:40](https://www.youtube.com/watch?v=Npwta2MZFEk&t=1360s) | $\tau$-bench (Tool-Agent-User): LLM user simulators, deterministic database checks, and the $\text{pass}^k$ reliability metric |
| [31:14](https://www.youtube.com/watch?v=Npwta2MZFEk&t=1874s) | The long-horizon verification bottleneck: days-to-weeks trajectories and subtle errors outrunning human review |
| [33:38](https://www.youtube.com/watch?v=Npwta2MZFEk&t=2018s) | Pillar 1 (Reliability): continuous evals, $\text{pass}^k$, large-scale simulation, and full-trajectory scoring |
| [42:31](https://www.youtube.com/watch?v=Npwta2MZFEk&t=2551s) | Pillar 2 (Calibrated Trust): verifiable evidence, targeted review pointers, and graduated autonomy rungs |
| [48:19](https://www.youtube.com/watch?v=Npwta2MZFEk&t=2899s) | Q&A: measuring trust with humans, judging open-ended long tasks, and user-simulator fidelity and personas |
| [1:01:56](https://www.youtube.com/watch?v=Npwta2MZFEk&t=3716s) | Q&A: scaling simulation cost, sparse robotics/VLA verification, scarce human attention, and multi-axis benchmarks |

## The verification ladder: from demos to interactive agents

Every era of AI has been shaped by where its ground-truth verification came from and how much it cost to obtain.

### Static benchmarks and accelerating saturation

1. **The demo era**: early AI systems such as Terry Winograd's **SHRDLU** (MIT PhD thesis), **ELIZA**, and expert systems demonstrated impressive behaviors without any systematic verification or benchmark measurement.
2. **Static human-labeled benchmarks**: statistical machine learning partitioned AI into narrow subfields (NLP, computer vision, RL) and well-contained prediction tasks (syntactic parsing, QA). Humans annotated gold labels once (expensive upfront, reusable forever), and models hill-climbed exact-match accuracy. Deep learning scaled dataset size dramatically — **ImageNet** crossed a million images — yet the verification loop stayed single-step: feed input, get prediction, compare against a fixed gold label.
3. **Faster and faster saturation**: as models improved, static benchmarks saturated on shrinking timelines — roughly **15–18 years** for **MNIST** to surpass humans, roughly **6 years** for **ImageNet**, and far less for **GLUE**.

Once models excelled at single-step labeling, the core question shifted from *"Can AI label?"* to ***"Can AI act?"*** Multi-step agents take sequences of actions, have many valid solution paths, and produce side effects. Early agent testbeds — text-based adventure games and **Mini World of Bits (MiniWoB)** — proved the concept but remained highly synthetic.

### Three agent benchmark milestones and their design principles

Karthik walks through three benchmarks from his lab to highlight the verification principle each introduced — and the limitation that forced the next step:

| Benchmark | Realistic task setting | Verification mechanism | Remaining limitation |
| --- | --- | --- | --- |
| **WebShop** | Simulated shopping site built from $> 1\text{M}$ scraped Amazon products + human buying requests | Match purchased item against **hidden database attributes** (color, size, specs) | Attributes are only a **proxy**; two items with identical attributes can still differ in unstated user preference |
| **SWE-bench** | Real GitHub issues on real open-source repositories | **Real GitHub unit tests** sourced alongside the issues (later refined via SWE-bench Verified with OpenAI) | **Non-interactive (one-shot)**: human specifies everything upfront; no back-and-forth clarification |
| **$\tau$-bench** (Tool-Agent-User) | Multi-turn customer service (e.g., shoe returns) interleaving tool use and user dialogue | **LLM user simulator** + **deterministic check of the final database state** (no LLM judge) | User simulator itself can make errors when users also execute actions (e.g., $\tau^2$-bench / $\tau^3$-bench) |

#### From reward proxies to real tests (WebShop $\to$ SWE-bench)

WebShop proved you could pair a realistic multi-step environment with scalable automatic verification by matching hidden attributes rather than hiring humans to grade every episode. SWE-bench removed even the synthetic reward proxy by pulling both issues and unit tests directly from public GitHub repositories. Although SWE-bench initially seemed daunting — Karthik recalls his colleague Ofir still teasing him that he once thought it would never be solved — automated verification fueled rapid hill-climbing to near-saturation (spawning SWE-bench Verified to fix imperfect human-written tests, and harder variants like SWE-bench Pro).

#### Adding interaction and reliability ($\tau$-bench and $\text{pass}^k$)

Real software engineering and customer service are rarely one-shot: users withhold context, and agents must ask clarifying questions while calling tools. **$\tau$-bench** (developed alongside real customer-service deployment challenges at Sierra) introduced two key ideas:

1. **Simulated users with deterministic state checks**: use an LLM as the user simulator to create natural multi-turn variation, yet verify success strictly by inspecting the **final hidden database state** (for example, whether the returned shoes updated inventory and order status) rather than trusting an LLM judge on the conversation log.
2. **$\text{pass}^k$ ("pass hat $k$", using the caret `^` rather than `@`)**: run the *same* task $k$ times under natural simulator variation, and count the agent as passing **only if it succeeds on all $k$ tries**.

Notice the sharp contrast with Lecture 20's coverage metric:

- **$\text{pass}@k$** asks: *"Did at least 1 of $k$ attempts succeed?"* (measures capability ceiling / coverage).
- **$\text{pass}^k$** asks: *"Did all $k$ of $k$ attempts succeed?"* (measures production reliability).

In production customer service handling thousands to $100{,}000$ shoe returns a day, a $60\%$ success rate on the same task is unacceptable; reliability must be measured explicitly rather than hidden inside average accuracy.

## Why long-horizon agents break current verification

Familiar benchmark pathologies — fast saturation, **Goodhart's law** (optimizing a metric until it ceases to measure the true goal), and training-set leakage — already weaken static leaderboards. Yet Karthik argues that an even larger shift is underway: **task horizon is growing exponentially** (illustrated by METR-style log-scale plots of task duration and daily use of Claude Code and Codex). Agents are moving from tasks taking minutes to tasks running for **days, weeks, or months**, sometimes with multiple cooperating agents.

Two forces combine to break human verification here:

1. **Volume mismatch**: agent output grows exponentially while human review capacity stays flat.
2. **Subtlety of errors**: back when Penn Treebank parsers scored $40\%$–$50\%$, errors jumped off the page. Today's agents are so capable that failures in a week-long trajectory are rare, subtle, and deeply buried.

Plotting systems along two axes — **Agent Reliability** (low vs. high) and **Ease of Verification** (hard vs. easy) — clarifies the goal:

- High capability + **hard to verify** pushes users into **YOLO mode** (where many coding-agent users sit today).
- Easy spot-checking + **low reliability** still fails in production.
- The target quadrant is **high reliability AND easy verification**.

## Pillar 1: Measuring and improving reliability

Karthik outlines four principles for turning reliability into an engineering discipline:

1. **Make evaluation continuous, not static**: instead of freezing a benchmark once until it saturates or leaks, treat evaluation as a living pipeline that updates automatically (following early steps like *SWE-bench Live* and *LiveCodeBench*) and even personalizes tests to an agent's observed failures.
2. **Treat reliability as a first-class metric**: frontier model cards still overwhelmingly highlight $\text{pass}@1$, even though running the same models internally shows $\text{pass}^k$ plunging sharply after just 3 or 4 trials. Importantly, **reliability is not the same as capability**: an agent that scores $60\%$ by reliably passing the *exact same* $60\%$ of tasks every time is far more useful than an erratic $60\%$ agent that succeeds randomly, because you understand its exact operating boundary.
3. **Scale simulation dramatically**: advanced agent benchmarks today contain only hundreds of tasks, and even $\tau$-bench ran at most 32–64 trials per task. Subtle, rare bugs only surface under thousands or millions of runs — just like **autonomous driving**, where nobody trusts a car after 10 test miles and safety depends on millions of simulated and real-world miles. Doing this without blowing up API budgets calls for smarter testing heuristics and specialized testing models rather than brute-force sweeps.
4. **Verify the entire trajectory, not just the final outcome**: two trajectories can finish with the same answer while one commits subtle policy or process violations along the way that will cause failures in slightly different runs. Process-level verification checks *how* the agent solved the task, not only whether the final state passed.

## Pillar 2: Calibrated trust for the human in the loop

Even an extraordinarily reliable agent will not be used effectively if humans cannot understand its work. The goal is not blind trust, but **calibrated trust** — trusting an agent at the exact level warranted by its actual reliability (neither over-trusting nor under-trusting).

For **people**, we calibrate trust through track records, credentials, audits, and accountability. For **traditional software**, we rely on unit tests, code reviews, and CI. For **AI agents**, Karthik proposes three concrete evaluation and design principles:

1. **Benchmark verifiable evidence**: evaluate not only whether an agent got the answer right, but how well it supplies citations, execution logs, and checkable evidence supporting its work.
2. **Benchmark targeted review pointers**: nobody can audit every artifact of a week-long run. Measure how accurately an agent flags the exact uncertain decisions, risky diffs, or edge cases where scarce human attention should focus.
3. **Graduated autonomy rungs**: rather than treating autonomy as binary, structure both evaluation and deployment in progressive rungs — starting with executing human-specified steps, advancing to drafting work for human approval, and earning broader autonomy over time as reliability is demonstrated.

## Key insights from the class Q&A

The extended Q&A sharpened several practical tensions in the framework:

- **Measuring trust itself & personalization**: one way to formalize an objective for explainability/trust is a *meta-evaluation* — give live human reviewers an agent's trajectory summary/evidence and test whether they can accurately identify errors. Because agents are becoming deeply personalized, oversight models must also account for individual users' biases and comprehension limits.
- **Judging open-ended judgment (research, medicine, finance)**: when an agent has finite compute to run ML research or drug discovery, "good judgment" can be evaluated both by goal attainment within budget and by scoring the efficiency and reasoning quality of the full trajectory.
- **User-simulator reliability & personas**: in $\tau$-bench, simulating the user was easier than being the agent, so GPT-4-era simulators worked well. In $\tau^2$-bench / $\tau^3$-bench — where the user must also take real actions (such as restarting a router or unplugging a cable during tech support) — user simulators themselves make errors, which future metrics may need to account for. Varying user personas and moods (e.g., frustrated vs. calm customers) is another crucial simulation axis.
- **Public verification beyond GitHub**: GitHub was uniquely convenient because issues and unit tests are public. Open-ended tasks (like 10-page deep research reports) lack clean unit tests; creative benchmarks may chain multiple public web sources (or noisy signals like Reddit upvotes, carefully accounting for attention-economy distortion), whereas proprietary tasks behind corporate firewalls remain difficult to benchmark publicly.
- **Affording million-run testing**: to avoid prohibitive API costs, Karthik suggests "simulating the simulation" — predicting reliability scaling curves from fewer data points (analogous to parameter scaling laws) or using adaptive/evolutionary perturbation search instead of exhaustive grid search.
- **Sparse outputs in robotics / VLAs**: when a vision-language-action model makes thousands of internal decisions before emitting one physical action, fall back to **modular verification** — validating smaller action subsequences before certifying full tasks.
- **Trust is longitudinal (and beware perceived manipulation)**: trust does not flip on at a single benchmark score; like a manager working with a new intern, calibrated trust accumulates across repeated atomic steps over time. And if an agent cherry-picks what to highlight, humans could perceive it as deceptive or manipulative — an open human-psychology challenge.
- **Amplifying scarce human attention & moving past single headline numbers**: fully manual review is impossible, and fully automated verification risks silent failures; verification agents should direct **scarce human attention** to the right moments. Similarly, relying on a single leaderboard score encourages narrow hill-climbing; multi-axis capability and process evaluations give much richer diagnostic signal, even though Pareto improvement across many axes is harder for labs to optimize.

## Takeaways

- Today's central agent bottleneck is **asymmetric**: generation is cheap and scaling fast, while human verification does not scale.
- Benchmark design evolved up a verification ladder: static gold labels $\to$ hidden-attribute proxies (WebShop) $\to$ real-world unit tests (SWE-bench) $\to$ simulated users with deterministic database checks ($\tau$-bench).
- Distinguish **capability** ($\text{pass}@k$ / $\text{pass}@1$) from **reliability** ($\text{pass}^k$: succeeding on *all* $k$ tries). A predictable $60\%$ agent beats an erratic $60\%$ agent.
- Reaching the **high-reliability + easy-verification** quadrant requires two pillars: (1) continuous, large-scale, full-trajectory reliability testing, and (2) calibrated trust built through verifiable evidence, targeted review pointers, and graduated autonomy rungs.
- Human attention is the scarcest resource in long-horizon agent workflows; the job of verification agents and interfaces is to amplify that attention rather than replace it blindly.

## Check your understanding

**1. What is the difference between $\text{pass}@k$ (Lecture 20) and $\text{pass}^k$ ("pass hat $k$") introduced in $\tau$-bench, and why does $\tau$-bench emphasize $\text{pass}^k$?**

Reference answer: $\text{pass}@k$ counts a task as solved if *at least one* of $k$ independent attempts succeeds, measuring capability coverage or an upper bound on selection. $\text{pass}^k$ counts a task as solved only if *all $k$* independent attempts succeed under natural interaction variations. In production settings like customer service (e.g., processing shoe returns thousands to $100{,}000$ times a day), getting a task right $60\%$ of the time is unusable; $\text{pass}^k$ measures whether an agent is consistently reliable across repeated runs rather than lucky on average.

**2. Trace the verification trade-off from WebShop to SWE-bench to $\tau$-bench: what problem did each new benchmark solve, and what limitation did it expose?**

Reference answer: WebShop brought agents into a realistic e-commerce site ($> 1\text{M}$ scraped Amazon products) and scaled automatic grading via hidden database attributes, but attribute matching was only a proxy for true user preferences. SWE-bench eliminated the synthetic proxy by taking both real tasks (GitHub issues) and real verification (unit tests) from public data, but remained a one-shot, non-interactive setting where the human hands over the entire spec upfront. $\tau$-bench added multi-turn human-agent interaction via LLM user simulators while preserving deterministic verification through final database state checks — yet as interactions grow more complex (e.g., users restarting routers in $\tau^2$-bench / $\tau^3$-bench), errors in the user simulator itself become a new concern.

**3. Why does Karthik argue that an agent scoring $60\%$ on the exact same tasks every time is preferable to an erratic agent scoring $60\%$ across random tasks?**

Reference answer: Both have the same headline accuracy ($60\%$), which shows why average capability is not the same as reliability. For the consistent agent, you know its exact failure boundary — where you can rely on it and where you must intervene. For the erratic agent, any task could silently fail on any run, making it impossible to deploy safely or calibrate human oversight.

**4. Why has verifying AI agents become qualitatively harder now than in earlier eras of machine learning (such as Penn Treebank parsing)?**

Reference answer: Two factors compound together. First, agent horizons have expanded from single-step predictions to trajectories spanning days or weeks with massive outputs that humans cannot inspect line by line. Second, agents are now much more capable — unlike $40\%$–$50\%$ accuracy parsers whose mistakes were obvious, modern agents make rare, subtle, nuanced errors buried inside huge volumes of plausible-looking output.

**5. What are the two pillars Karthik proposes to escape the choice between "impossible manual review" and "YOLO mode," and what concrete mechanisms belong to each?**

Reference answer: Pillar 1 is **Reliability**: (a) continuous, auto-updating benchmarks (like SWE-bench Live / LiveCodeBench) instead of static ones, (b) treating reliability metrics like $\text{pass}^k$ as first-class citizens, (c) scaling simulated testing to thousands or millions of runs (analogous to autonomous-driving miles) using smart heuristics, and (d) verifying full trajectories/processes rather than only final outcomes. Pillar 2 is **Calibrated Trust**: (a) benchmarking how well agents produce checkable evidence (citations, logs), (b) benchmarking how accurately agents point scarce human reviewers to specific uncertain or risky spots, and (c) structuring deployment in graduated autonomy rungs that expand freedom over time.

## Connections

This lecture closes the course by reframing themes from across the semester: **Lecture 7** (WebShop and web benchmarks), **Lecture 6 and Lecture 14** (SWE-bench and the human-verification bottleneck identified in OpenHands user studies — *"it is hard to confirm whether it did a good job"*), **Lecture 13** (agentic safety), and **Lecture 20** (contrasting $\text{pass}@k$ capability coverage with $\text{pass}^k$ production reliability).
