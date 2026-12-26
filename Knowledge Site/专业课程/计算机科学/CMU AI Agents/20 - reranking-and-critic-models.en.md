---
slug: "20-reranking-and-critic-models"
title: "Reranking and Critic Models: Trajectory-Level Test-Time Scaling"
summary: "How agents spend extra inference-time compute at the trajectory level: parallel sampling and pass@k coverage, verifier-based selection and Minimum Bayes Risk, iterative refinement, combining breadth with depth via PDR and Recursive Tournament Voting, and optimizing the harness alongside model weights."
updatedAt: "2026-12-26"
content_type: "video-course"
tags:
  - "ai-agents"
  - "test-time-scaling"
  - "reranking"
  - "critic-models"
  - "harness-optimization"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 20. Reranking and Critic Models"
    url: "https://www.youtube.com/watch?v=0ju3yJP47JM"
    author: "Daniel Fried"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 course site"
    url: "https://cmu-agents.com"
---

## Why trajectory-level scaling comes first

This lecture is the first of two sessions on search and test-time scaling. Rather than deciding step by step inside a single run (the focus of Lecture 21), it asks what an agent system can gain by **producing whole trajectories and deciding what to do from their outcomes**:

1. **Breadth (parallel sampling + selection)**: run many independent attempts from the same starting state and pick the best one.
2. **Depth (iterative refinement)**: evaluate a trajectory, extract feedback, and revise the attempt across sequential rounds.
3. **Breadth + depth combined**: aggregate lessons across multiple parallel trajectories to guide the next wave of attempts.
4. **System-level optimization**: move one level above individual trajectories and iteratively optimize the **agent harness** itself — or alternate between optimizing the harness and the model weights.

The recurring engineering theme is that test-time scaling is a **multi-component system** (generator, verifier/critic, reflector/aggregator). Gains are bounded by whichever component is weakest, so diagnosing each part separately matters as much as inventing a new algorithm.

## Timeline

| Time | Topic |
| --- | --- |
| 0:00 | Trajectory-level search vs. within-trajectory search in the next lecture |
| 0:55 | Repeated parallel sampling across environment copies, softmax temperature, and fixed $T = 1.0$ |
| 4:48 | Measuring candidate coverage with $\text{pass}@k$, its formula, and why an idealized metric is still useful |
| 11:40 | The coverage-versus-selection gap in Codex (2021) and Large Language Monkeys |
| 13:10 | Candidate selection: exact verifiers, generated tests (CodeT), fine-tuned judges (SWE-Gym), and Best-of-$N$ |
| 18:42 | Self-consistency and Minimum Bayes Risk across reasoning traces and execution outputs |
| 21:31 | How an imperfect verifier ($Q$ and $R$) pulls Best-of-$N$ far below $\text{pass}@k$ |
| 23:34 | Iterative refinement (Reflexion, Self-Debugging, Self-Refine), flip errors, and oracle diagnostics |
| 30:51 | Combining breadth and depth: Parallel-Distill-Refine (PDR), trajectory summaries, and Recursive Tournament Voting |
| 41:41 | Automated harness optimization (Meta-Harness) and alternating weight-and-harness co-optimization |

## Parallel sampling and coverage

### Sampling independent trajectories

The simplest form of search is to try the same task repeatedly from the same initialized environment. For a web agent, this means spinning up multiple copies of the environment and sampling actions from the language model in each branch until every run terminates.

You could run these attempts serially (finish, reset, restart), but running copies in parallel lets the inference server **batch** action predictions across branches. In this baseline setup, trajectories are strictly independent: one branch cannot see what another branch tried, so diversity comes solely from sampling randomness in the model (and any stochasticity in the environment).

At each token step, a language model turns unnormalized scores (logits) $z_i$ into a probability distribution via softmax with temperature $T$:

$$
P(y_i) = \frac{\exp\!\left(\frac{z_i}{T}\right)}{\sum_{j} \exp\!\left(\frac{z_j}{T}\right)}
$$

Raising $T$ flattens the distribution and increases diversity; lowering $T$ sharpens it. However, the lecture flags an important practical shift: **many recent RL-trained models fix the temperature at $T = 1.0$** to match the sampling distribution used during reinforcement learning. When you cannot tune $T$ freely, diversity has to come from other mechanisms.

### Measuring candidate pools with $\text{pass}@k$

On tasks with a binary verifier (e.g., math reasoning or code generation with unit tests), the standard measure of candidate-pool coverage is **$\text{pass}@k$**: out of $k$ independent attempts on a problem, did at least one succeed? For instance, if you generate 8 candidate solutions and at least one passes the verifier, that instance scores 1; you then average across the dataset.

If each independent attempt succeeds with probability $p$, the probability that all $k$ attempts fail is $(1 - p)^k$. Therefore, the probability that at least one succeeds is:

$$
\text{pass}@k = 1 - (1 - p)^k
$$

This curve climbs steeply with $k$ (typically plotted on a log scale of attempts or inference compute):

- With a single-attempt success rate of $p = 0.25$, $\text{pass}@100 = 1 - 0.75^{100}$, which is practically $100\%$.
- Even when $p = 0.02$, sampling enough independent trajectories can still push coverage very high — **assuming you could pick a correct answer out of the pool**.

When a student asks why such a permissive, idealized metric is used at all, the lecturer gives three concrete reasons:

1. **Some domains have exact verifiers**: in formal theorem proving (such as Lean), assuming the theorem is formalized correctly, any candidate proof that compiles is guaranteed valid. The same holds when complete reference tests define the task (as in AlphaCode).
2. **Upper bound for selection**: $\text{pass}@k$ tells you the ceiling an oracle selector could reach. If $\text{pass}@k$ itself is low, improving your reranker will not help — you must improve candidate diversity first.
3. **RL headroom**: during reinforcement learning, $\text{pass}@k$ measures whether the current policy generates enough successful trajectories to learn from; if coverage is near zero, RL stalls.

### Five ways to improve coverage

1. **Sample more candidates** (increase $k$).
2. **Raise temperature** where the model allows it (studied systematically in the 2021 Codex paper — distinct from OpenAI's newer Codex agent).
3. **Break independence within one pass**: let the model see its own earlier attempts and explicitly generate distinct alternatives (e.g., *Verbalized Sampling*, which also generates probabilities for a sampling distribution).
4. **Prompt diversity**: give each attempt a different solution strategy, or — in user modeling and social-agent settings — a different persona. CMU work on *Mode Conditioning* (Chen Wu) analyzes this systematically.
5. **Train directly for $\text{pass}@k$**: instead of optimizing only single-sample accuracy, train the policy so a set of $k$ samples covers the solution (the lecture cites several CMU papers along this line, including work on differential smoothing and direct $\text{pass}@k$ objectives).

### The gap between coverage and selection

High coverage does not guarantee high final accuracy. Two landmark results illustrate the gap:

- **Codex (2021)**: $\text{pass}@k$ climbs up to roughly $70\%$ at 100 candidates without flattening, yet selectors based on raw model log-probabilities did not substantially outperform random choice.
- **Large Language Monkeys**: scaling the number of sampled candidates again revealed a wide gap between $\text{pass}@k$ coverage and single-answer accuracy after selection.

This yields a practical diagnostic workflow: **measure $\text{pass}@k$ first, measure how close your selector gets to $\text{pass}@k$, and invest in whichever side is the bottleneck**.

> **Key takeaway**: Trajectory-level test-time scaling trades inference compute along two axes: **breadth** (parallel sampling + selection) and **depth** (sequential refinement from feedback).

> **Key takeaway**: Always separate **coverage** ($\text{pass}@k$) from **selection accuracy**: if $\text{pass}@k$ is low, fix diversity; if $\text{pass}@k$ is high but accuracy is low, fix the critic/verifier.

## Selecting candidates: rerankers, critics, and consensus

| Selection signal | How it works | Key examples | Main limitation |
| --- | --- | --- | --- |
| Ground-truth verifier | Run exact checker on each candidate and return any passing one | Lean proof checker, complete reference unit tests | Unavailable for most open-ended or real-world tasks |
| Generated tests / fuzzing | Generate test cases from problem spec/starter code and filter candidates by pass rate | CodeT (agreement-based test selection), fuzzing | Depends on generated tests being accurate and non-trivial |
| Prompted or fine-tuned reward model (critic) | Score each trajectory with an LLM judge or binary classifier; pick highest score (Best-of-$N$) | Off-the-shelf LLM judge; SWE-Gym verifier trained on SWE-bench trajectories | False positives and miscalibration degrade Best-of-$N$ |
| Consensus / Minimum Bayes Risk (MBR) | Group candidates by final answer or execution output; pick from the largest cluster | Self-consistency, AlphaCode, MBR-Exec, similarity clustering | Fails when the model is consistently wrong across samples |

### Fine-tuned verifiers and Best-of-$N$

A concrete agentic example is **SWE-Gym** (Jiayi Pan, Graham Neubig, and collaborators), which trains a verifier to judge whether an agent trajectory correctly resolved a GitHub issue on SWE-bench. Given a corpus of labeled trajectories (pass/fail determined by ground-truth test cases), a language model is fine-tuned as a binary classifier over the full trajectory. At inference time, as the number of rollouts increases, reranking with this verifier produces steady test-time scaling gains.

In **Best-of-$N$** selection, the critic assigns each candidate a scalar score — for a binary classifier, the positive-class logit (which, if well calibrated, estimates the probability of correctness) — and returns the argmax. When the reward model shares parameters with the generator (for example, adding a reward head or adapter on top of the same backbone, as in RLHF), scoring can be done very efficiently right after generation.

### Self-consistency and Minimum Bayes Risk

When no external verifier or trained reward model is available, the distribution of sampled answers itself carries signal. **Self-consistency** groups candidate reasoning paths by their final answer and selects the majority cluster.

As surveyed by Sean Welleck and collaborators on meta-generation strategies, majority voting can be derived as **Minimum Bayes Risk (MBR)** decoding: we want the answer $a$ that maximizes marginal probability over all latent reasoning traces $r$ that could produce it,

$$
\arg\max_{a} \sum_{r} P(a, r \mid x)
$$

which Monte Carlo sampling approximates by drawing traces, grouping by final answer, and picking the largest group.

Crucially, this generalizes cleanly to **agentic execution**:

- **Program execution example**: suppose the task is "sum the even numbers up to and including $n = 12$." Sample multiple candidate programs, execute them in the environment, group the programs by their execution output, and select a program from the largest output cluster (pioneered by *AlphaCode* and *MBR-Exec*).
- **Non-exact outputs**: when trajectories do not produce identical strings or scalar outputs, compute pairwise similarities across outputs to cluster them and choose from a large cluster — still an instance of MBR.

### Why an imperfect verifier hurts so much

In practice, LLM judges, synthetic tests, and consensus methods all make errors. Model a binary verifier by two rates:

- $Q = P(\text{accept} \mid \text{correct})$ (true positive rate, want high)
- $R = P(\text{accept} \mid \text{wrong})$ (false positive rate, want low)

Only an ideal verifier ($Q = 1, R = 0$) reaches the $\text{pass}@k$ ceiling. The lecture illustrates how steep the penalty is in practice: even with a seemingly strong judge that accepts $95\%$ of correct answers ($Q = 0.95$) and has a $10\%$ false-positive rate ($R = 0.10$), Best-of-$N$ accuracy drops from **nearly $100\%$ ($\text{pass}@k$) down to roughly $75\%$**. Why? Because as $k$ grows, if single-attempt accuracy $p$ is moderate or small, the candidate pool contains many wrong solutions; even a $10\%$ false-positive rate produces plenty of wrong answers that fool the judge.

Furthermore:

- If the classifier carries **no signal**, selection performs no better than picking one sample at random.
- If the classifier is **biased in the wrong direction**, selection performs *worse* than a single sample.

> **Pitfall**: Even strong imperfect verifiers (e.g., $Q = 0.95, R = 0.10$) incur sharp drops from $\text{pass}@k$ as candidate pools grow, because false positives accumulate across many wrong candidates.

## Iterative trajectory refinement

Parallel sampling scales **breadth** (independent attempts at the same time). Iterative refinement scales **depth**: generate a trajectory, obtain feedback on it, and let the agent revise its solution conditioned on the feedback (and often its prior attempt), repeating across rounds. Unlike parallel sampling, refinement is **inherently sequential** — round $t + 1$ must wait for round $t$ to execute and be evaluated.

### Reflexion and feedback sources

**Reflexion** (also covered earlier in Lecture 4) is an early canonical agent framework for trajectory refinement:

1. The agent executes a trajectory to solve a task.
2. An **evaluator** produces a score (either a ground-truth binary signal like proof compilation / unit-test pass, or a predicted numeric score from a judge).
3. A **reflector** generates natural-language feedback diagnosing what went right or wrong.
4. The agent retries the task conditioned on the evaluation signal and the natural-language reflection.

In the lecture's question-answering example ("What was the series of battles?"), the model outputs an answer, receives the ground-truth signal that it is incorrect, generates a natural-language reflection on the mistake, and attempts the question again.

Every signal used for candidate selection can also drive refinement:

- Ground-truth execution feedback (e.g., *Self-Debugging* for code, proof checkers).
- Predicted unit tests or trained reward models.
- The agent judging itself (*Self-Refine*).
- Signals derived from comparing multiple candidates (*Parallel-Distill-Refine*).

### Flip errors and diagnosing bottlenecks with oracles

Iterative refinement is not guaranteed to improve accuracy. Two distinct failure points enter the loop:

1. **Evaluation / feedback errors**: the judge misclassifies a good trajectory or gives misleading feedback.
2. **Conditioning errors**: even given accurate feedback, the generator fails to use it productively.

Because of these errors, **correct answers can flip to incorrect** during revision; empirical analyses on QA tasks showed that these regressions can outweigh the cases where incorrect answers flip to correct.

To debug a test-time scaling system systematically, the lecturer recommends **oracle ablations** on each module:

- **Testing the selector**: hand it a candidate pool guaranteed to contain a ground-truth solution and measure whether it picks the right one.
- **Testing the refiner**: pair an incorrect trajectory with feedback known to be accurate; if the model still cannot fix the solution, the bottleneck is feedback-following (requiring better training or a different feedback format), not the evaluator.

## Combining breadth and depth

### Parallel-Distill-Refine (PDR)

Why choose only parallel breadth or serial depth? **Parallel-Distill-Refine (PDR)** lets parallel branches inform one another:

1. **Parallel generation**: produce multiple independent candidate solutions (breadth).
2. **Distillation**: feed the candidates (and any environment feedback) into a language model to synthesize a structured or natural-language summary of what worked and what failed across attempts.
3. **Refinement**: use that cross-candidate summary as starting context for a fresh wave of attempts.

PDR generalizes both self-consistency (comparing multiple candidates) and Reflexion (revising from feedback), except the feedback aggregates evidence across *many* trajectories instead of one.

In Q&A, the lecturer clarifies the compute trade-off: PDR costs more compute and wall-clock latency than pure breadth because every parallel wave hits a synchronization barrier before distillation. It pays off on complex agentic tasks with huge solution spaces where Trajectory A solves one part correctly and Trajectory B solves another — stitching their insights together unlocks solutions that neither pure breadth nor single-track reflection can easily reach. Most published multi-candidate refinement papers stop at **two stages** because of diminishing returns and cost (unlike single-candidate Reflexion or harness optimization, which run more iterations).

### Case study: coding agents with summaries and Recursive Tournament Voting

Applying cross-candidate selection and distillation to real coding agents (evaluated on SWE-bench in work from Meta) runs into an immediate context problem: **raw agent trajectories are too long to fit side by side inside a judge's context window**.

The system solves this with three mechanisms working together:

1. **Problem-specific structured summaries**: instead of feeding raw tool logs into the judge, prompt the model to extract compact summaries capturing (a) **key codebase discoveries** — for example, discovering that adding zero-matrix classes in a repository evaluates to a scalar zero — and (b) the **solution approach** attempted.
2. **Recursive Tournament Voting (RTV)**: narrow candidates in a March Madness-style bracket. Pair up candidate summaries, ask an LLM judge which is better, advance the winner, and repeat until the pool shrinks to a target size (e.g., from 16 trajectories down to 4, or all the way to 1).
3. **Judge self-consistency**: because a judge generating a chain of thought has high variance, sample multiple independent judgments per match (e.g., 8 judgments per pair) and take a majority vote.

The full two-iteration pipeline runs:

$$
16\text{ rollouts} \xrightarrow{\text{summarize}} \text{RTV} \to 4\text{ summaries} \xrightarrow{\text{aggregate}} 16\text{ new rollouts} \xrightarrow{\text{summarize + RTV}} 1\text{ final patch}
$$

Ablations on 100 SWE-bench tasks separate the contribution of each piece:

| Variant | What it does | Empirical takeaway on 100 SWE-bench tasks |
| --- | --- | --- |
| Single rollout (iter 0 $\to$ iter 1) | Single-track revision (Reflexion-like) | Modest gain: $69.8 \to 70.8$ |
| Parallel + random selection + summary conditioning | Aggregate randomly chosen candidates into next wave | Larger gain than single-track revision |
| Parallel + RTV judge + summary conditioning | Select top summaries via recursive tournament voting, then refine | Best overall performance, but at very high inference cost |

> **Architecture comparison: breadth versus depth**
>
> | Dimension | Breadth | Depth |
> | --- | --- | --- |
> | Approach | Sample many trajectories in parallel, then rerank with verifiers or critics | Refine one trajectory iteratively using feedback |
> | Gain | Higher coverage $\text{pass}@k$ | Higher quality per trajectory |
> | Bottleneck | False positives accumulate as the candidate pool grows | Flip errors, feedback quality and latency |
> | Fit | Independent attempts that can run in parallel | Tasks that support self-debugging and verification |

## Harness optimization and co-optimizing with weights

In the closing segment, the lecture steps up one level of abstraction from optimizing trajectories *inside* a fixed agent to optimizing the **agent harness itself** — the code that orchestrates prompts, few-shot examples, memory, and tool calls around a language model.

### Meta-Harness: a coding agent optimizing the harness

**Meta-Harness** keeps the underlying language model weights completely fixed and automates harness engineering:

1. Maintain a filesystem storing all prior harness code versions, their evaluation scores, and full execution traces/logs.
2. Instruct a **proposer coding agent** (for instance, Claude Code) with file-inspection tools to read prior code, scores, and logs, and propose edits to the harness code.
3. Evaluate the new harness with the fixed LM on a fixed evaluation suite, save the new code and traces back into the filesystem, and repeat.

Instead of manually compressing past attempts into a fixed summary format, the filesystem lets the proposer inspect whatever logs it deems relevant. As the lecturer notes, Meta-Harness is largely **undirected/unstructured** (the proposer decides on its own which prior harnesses to modify), and active research is exploring more structured search over harness space.

### Co-optimizing harness and weights

Harnesses are typically tuned for a specific model, and fine-tuning a model takes place inside a specific harness. A recent paper mentioned at the end of the lecture (transcribed as *Whale*) asks why not optimize both together via **alternating optimization**:

1. **Fix the harness, update the weights**: collect successful trajectories inside the current harness and update model weights via rejection-sampling supervised fine-tuning (rejection SFT, covered earlier in the course).
2. **Fix the weights, update the harness**: run Meta-Harness to adapt the harness code to the newly updated model.
3. **Alternate** across rounds (for a fixed step budget or until performance plateaus).

Across multiple datasets shown in the lecture, joint alternating optimization outperforms optimizing only the harness (Meta-Harness) and optimizing only the weights (rejection SFT).

## Takeaways

- Combining breadth and depth (PDR, structured trajectory summaries, Recursive Tournament Voting) improves performance on complex coding tasks when partial insights can be stitched together, at substantial inference and latency cost.
- Treat test-time scaling as an engineered system: run oracle ablations on the generator, verifier, and refiner to pinpoint the true bottleneck.
- Beyond individual trajectories, automated harness search (Meta-Harness) and alternating harness-plus-weight co-optimization turn harness design itself into an iterative optimization loop.

## Check your understanding

**1. Why is $\text{pass}@k$ still valuable as a metric even though it assumes an unrealistic oracle selector?**

> **Reference answer**: The lecture gives three reasons. First, in domains with exact verifiers — such as formal theorem proving in Lean (once the theorem is properly formalized) or coding tasks with complete reference test suites (like AlphaCode) — you genuinely can pick any passing candidate, so $\text{pass}@k$ equals actual performance. Second, in domains without exact verifiers, $\text{pass}@k$ serves as an upper bound for any reranker, diagnosing whether your bottleneck is candidate diversity (low $\text{pass}@k$) or candidate selection (high $\text{pass}@k$, low Best-of-$N$). Third, in RL training, $\text{pass}@k$ measures whether the current policy produces enough successful trajectories to provide learning signal.

**2. Suppose a model solves a problem with probability $p = 0.25$ on one try, and you sample $k$ independent attempts. How do you compute $\text{pass}@k$, and why might an imperfect judge with $Q = 0.95$ and $R = 0.10$ still drop Best-of-$N$ to around $75\%$?**

> **Reference answer**: Because attempts are independent, all $k$ fail with probability $(1 - p)^k$, so $\text{pass}@k = 1 - (1 - p)^k$ (at $p = 0.25$ and $k = 100$, this is $1 - 0.75^{100} \approx 100\%$). An imperfect verifier accepts a correct answer with probability $Q = 0.95$ and mistakenly accepts a wrong answer with probability $R = 0.10$. In a large candidate pool, wrong answers are numerous; a $10\%$ false-positive rate lets wrong candidates receive high scores and outrank or displace correct ones, pulling realized Best-of-$N$ accuracy far below the $\text{pass}@k$ ceiling (around $75\%$ in the lecture's illustration).

**3. How does Minimum Bayes Risk (MBR) explain both reasoning self-consistency and execution-based selection in coding agents?**

> **Reference answer**: MBR chooses the output that maximizes marginal probability after marginalizing over the different paths that produce it. For reasoning tasks, we sample multiple reasoning traces, group them by final answer, and choose the largest cluster (majority voting). For coding agents, different programs can implement the same behavior (such as summing even numbers up to $n = 12$); executing each sampled program, grouping candidates by execution output, and choosing from the largest output cluster (as in AlphaCode and MBR-Exec) applies the exact same marginalization principle to executable programs — and generalizes via pairwise similarity clustering when exact output matching is not possible.

**4. Why can iterative refinement (like Reflexion) sometimes fail to help, and how do you diagnose where the failure lies?**

> **Reference answer**: Refinement introduces two failure points: the evaluator/reflector can give wrong judgments or misleading feedback, and the generator can fail to condition properly on feedback. As a result, correct answers flipping to incorrect can outweigh incorrect answers flipping to correct. To diagnose the bottleneck, run oracle ablations on each component: give the selector a pool guaranteed to contain a correct solution to measure selection quality, and give the refiner an incorrect solution paired with known-good feedback to test whether the model can actually use feedback to improve.

**5. Why did the Meta SWE-bench system combine structured trajectory summaries, Recursive Tournament Voting, and judge self-consistency instead of putting all 16 trajectories directly into one judge prompt?**

> **Reference answer**: Raw coding-agent trajectories contain long tool-call histories that cannot fit simultaneously inside a single judge's context window. Structured summaries compress each trajectory into key codebase discoveries (e.g., how zero-matrix addition behaves) and the solution strategy. Recursive Tournament Voting compares candidates in small brackets (such as pairs) across rounds to narrow 16 trajectories down to 4 (for cross-candidate distillation) or 1 final answer. Sampling multiple independent CoT judgments per match (e.g., 8 votes) and taking the majority suppresses randomness in the LLM judge.

**6. What is the motivation for alternating between weight updates and harness optimization rather than optimizing only one of them?**

> **Reference answer**: Harnesses are designed around the strengths and quirks of a particular model, while fine-tuning updates a model inside a particular harness. Optimizing only the harness (Meta-Harness) leaves the model weights fixed; optimizing only the weights (rejection SFT) keeps a potentially suboptimal harness fixed. Alternating between rejection SFT (holding the harness fixed) and Meta-Harness (holding the updated weights fixed) adapts both parts to each other, outperforming either direction alone across the lecture's benchmarks.

## Connections

This lecture connects directly to **Lecture 4** (Reflexion), **Lecture 6 and Lecture 8** (SWE-Gym verifiers and rejection-sampling SFT), and sets the foundation for **Lecture 21**, which moves from selecting between complete trajectories to making structured search and world-model decisions *within* a single trajectory.
