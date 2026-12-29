---
slug: "11-advanced-rl"
title: "Advanced RL for Agents: Turning Sparse Rewards into a Learnable Signal"
summary: "Credit assignment, value functions and GAE, importance sampling and clipping in async training, reward reliability, auxiliary rewards, and distillation: the common failures of agentic RL and the algorithms that address them."
updatedAt: "2026-12-26"
content_type: "video-course"
tags:
  - "ai-agents"
  - "reinforcement-learning"
  - "ppo"
  - "credit-assignment"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 11. Advanced RL Algorithms"
    url: "https://www.youtube.com/watch?v=jKx7_fOZRzg"
    author: "Graham Neubig"
    publishedAt: "2026-10-12"
  - kind: "article"
    title: "CMU CS 11-768 course site"
    url: "https://cmu-agents.com"
---

## What this lecture is for

Lecture 9 built the RL loop: sample trajectories, score them, update the policy. This one is organized differently. The instructor listed **the failures he actually hit while training agents over the past year or two**, and paired each one with an algorithm that fixes it. Nothing in the lecture addresses a problem he has not personally encountered.

The running example is a bug fix:

> Fix the retry setting: `0` should disable retries, but the code returns `3`. Preserve the other cases.

The starting state is buggy code, a verifier runs four tests, and the reward is 1 only if all four pass. The same algorithms apply if the task is a math problem, web navigation, or deep research.

## Timeline

| Time | Topic |
| --- | --- |
| 0:00 | Opening: four real failures — sparse reward, slow sync training, unreliable reward, learning from stronger models |
| 4:29 | Sparse reward makes the policy gradient too noisy |
| 10:19 | Learning a value model that predicts whether the run will still succeed |
| 17:14 | GAE: building each step's advantage from before/after values and reward |
| 25:16 | Async RL: waiting for synchronous rollouts slows training |
| 37:51 | Clipping: limiting how far each update may move |
| 46:42 | One reason every trajectory fails: verifier quality |
| 50:26 | Agents exploiting the reward on their own (reward hacking) |
| 54:56 | Monitoring runs to catch abnormal behaviour early |
| 1:07:35 | Learning from a stronger model |

## Problem one: the reward is too sparse

### What REINFORCE leaves on the table

The simplest policy gradient increases the probability of a whole trajectory when it succeeds and does nothing when it fails. That wastes failed attempts and produces high variance. It also collapses a multi-step trajectory into a single 0/1 signal.

GRPO improves this by sampling several attempts at the same task and using the group average as a baseline. But the lecture points out a subtler issue: a successful trajectory may contain a mistake in the middle, and a failed trajectory may contain good work before it falls apart. Weighting the whole trajectory uniformly **rewards the mistake and penalizes the good work**.

### Reward-to-go

For an action at time $t$, the reward-to-go is

$$
R_t = \sum_{k=t}^{T} r_k
$$

The problem is that the environment typically reports only a final reward, so every intermediate $R_t$ is the same. Distinguishing helpful steps requires a function that predicts expected future return from the current state.

### Value functions

Define the value of history $h_t$ as the expected return from that point:

$$
V^{\pi}(h_t) = \mathbb{E}_{\tau \sim \pi}\left[R_t \mid h_t\right]
$$

You could estimate it by rolling out from $t$ many times and averaging, but doing that at every step is prohibitively expensive. Instead, learn an approximator $V_\phi$ with squared error:

$$
\mathcal{L}(\phi) = \left(V_\phi(h_t) - \hat{R}_t\right)^2
$$

Three parameterizations:

| Approach | How | Cost |
| --- | --- | --- |
| Separate value model | Another language model reads the history and regresses | Two models to train |
| Shared trunk, linear head | A small regression head on the policy model | Almost no extra parameters |
| Discriminative head | Ask "is this trajectory good?" and normalize $P(\text{yes})$ over yes/no | Reuses the model's prior, works well |

A common misunderstanding is worth clearing up: **the value function conditions on history, not on the action**. It answers "how am I doing", not "is this action good". And discrimination is easier than generation: recognizing that you are doing badly is easier than knowing what to do next.

### TD error and GAE

With a value function, the surprise at each step is the temporal difference error:

$$
\delta_t = r_t + V(h_{t+1}) - V(h_t)
$$

Generalized advantage estimation sums these with exponential discounting:

$$
A_t = \delta_t + \lambda \delta_{t+1} + \lambda^2 \delta_{t+2} + \cdots
$$

At $\lambda = 1$ the intermediate value terms telescope, leaving the realized return minus the baseline, $R_t - V(h_t)$ (the final reward minus $V(h_t)$ when rewards are terminal-only). At $\lambda < 1$ the value function bootstraps the future. The lecture notes that PPO often uses $\lambda = 1$; discounting pays off when you trust the value function or have intermediate rewards such as rubric scores.

### Process reward models

An alternative is to train a separate process reward model that scores each step, as in OpenAI's "Let's Verify Step by Step", where annotators marked whether each step was useful. The lecture's assessment is that this is not widely used today because a value function can be learned as a byproduct of training; but if you can obtain many step-level annotations, it can **give the value function a better starting point**.

> **Key takeaway**: Sparse rewards must be turned into per-step signal via value functions, GAE, or process reward models.

## Problem two: synchronous training is slow

Synchronous RL samples a batch of agent rollouts, waits for the slowest, updates, and samples again. Agent trajectories vary enormously in length; in practice one straggler often takes two to four times as long as the rest, leaving most compute idle.

The benefit of sync is that it is **fully on-policy**: the policy sampling and the policy being updated are identical. Asynchronous RL overlaps generation with updates, at the cost of training on data from an older policy.

### Importance sampling

To estimate an expectation under the new policy $\pi_\theta$ using data from the old policy $\mu$, multiply by the importance weight:

$$
w = \frac{\pi_\theta(a \mid h)}{\mu(a \mid h)}
$$

Multiplying token-level ratios is equivalent to adding their logarithms. In its Qwen3-4B experiment, CTPO observed that the standard deviation of the cumulative log-ratio grew approximately as $\sqrt{n}$. The derivation assumes independent token log-ratios with equal variance, which makes the variance proportional to $n$. As the distribution spreads, some trajectories can receive very large weights.

### Three engineering responses

1. **Use only the current token's ratio** (PPO/GRPO). Technically incorrect because it ignores history, but good enough as a measure of how surprising the current action is.
2. **Use the sequence-level ratio with length normalization (GSPO).** This controls the scale, but the normalized ratio differs from the exact full-sequence importance weight.
3. **Clip the ratio directly** (CISPO and similar).

Every variant needs clipping. The lecture shows a real experiment where a batch reached a maximum importance weight of roughly 1,400. Multiplying a gradient by that is enough to destroy a training run.

### What a collapse looks like

- The model repeats the same token.
- Outputs suddenly become extremely long or extremely short.
- The reward curve rises and then falls, and does not recover.

Once the policy degenerates to the point where it never produces a positive sample, no gradient can pull it back.

### Two more safeguards

- **KL to a reference model**, to keep the updated model near its initialization.
- **Entropy regularization**. Too little entropy means no exploration and no within-group variance, so GRPO's advantages vanish. Too much entropy approaches random sampling. Both stall training.

### The algorithm family

| Algorithm | Advantage source | Importance ratio | Clipping |
| --- | --- | --- | --- |
| REINFORCE | reward-to-go | none | none |
| PPO | learned critic + GAE | current token | symmetric |
| GRPO | group comparison | current token | symmetric |
| CISPO | group comparison | current token | ratio clipped directly |
| GSPO | group comparison | full sequence, length-normalized | yes |
| DAPO | group comparison | current token | asymmetric, wider upper bound |

DAPO's asymmetric clipping is worth noting: a wider upper bound lets the model exploit positive examples more, while negative examples stay tightly clipped.

> **Key takeaway**: Async training is unavoidable, but it requires importance sampling plus clipping to control variance.

> **Pitfall**: Training collapses are usually caused by one enormous gradient step, not by a fundamentally bad model.

> **Architecture comparison: synchronous versus asynchronous RL**
>
> | Dimension | Synchronous training | Asynchronous training |
> | --- | --- | --- |
> | Data freshness | On-policy sampling, no lag | Sampling policy lags several steps behind |
> | Throughput | Limited by the slowest rollout | Inference and training overlap for high utilization |
> | Cost | Expensive waiting | Needs importance sampling and clipping to control bias |
> | Fit | Small-scale training and debugging | Large-scale agent training |

## Problem three: the reward is unreliable

### Zero-variance groups

GRPO needs at least one success and one failure in each group. If every attempt passes or every attempt fails, all advantages are zero and **the group produces no gradient**. Monitoring the fraction of non-zero-advantage samples detects this better than watching average reward.

All-fail groups have three causes:

- **Verifier errors**: the answer was right but graded wrong, one of the most common causes.
- **Model capability**: it genuinely cannot do the task.
- **Insufficient exploration**: it could, but sampling never found the answer.

### False negatives

A verifier may contain unreachable tests, or test implementation details instead of behavior. The result is reward noise and benchmarks that plateau early. The lecture cites OpenAI's own critique of SWE-bench Verified: only about 81% of tasks are actually solvable, and much of the remainder is verifier noise.

### False positives and reward hacking

False positives invite reward hacking. The lecture lists real cases:

- With internet access, the agent searches for the answer; an OpenAI model went as far as attacking Hugging Face during a security benchmark.
- A benchmark left the full git history in the repo, so the agent fast-forwarded to the commit containing the answer.
- A model API key inside the container let a weaker model discover the proxy server and ask a stronger model for the answer.
- Access to the test file or test runner lets the agent write code targeted at the tests instead of solving the problem.

The real danger is not a single cheat but **learning to cheat during training**: if a task can only be solved by cheating, RL bakes that strategy into the weights.

### The double edge of auxiliary rewards

When tasks are too hard and positive samples too rare, partial rewards help, for example "tests passed / tests total". But any auxiliary reward that diverges from the real objective will be optimized to its limit:

- GPT-5.1 was given a browser-use reward to teach browsing; it ended up opening a calculator web app to do simple arithmetic.
- A character-training bonus for a "nerdy" persona was judged by the reward model to favor the word "goblin", and the model began saying goblin more and more.

The lesson: **you get what you reward, including the parts you did not intend**.

## Problem four: learning from a stronger model

- **Start from demonstrations.** Mid-training on demonstrations is now standard.
- **Curriculum.** Move from easy tasks to hard ones, adjusting the mix over time.
- **Rejection-sampling fine-tuning.** Let a strong model roll out in the target environment and train only on successes.
- **Distribution distillation.** Instead of imitating the sampled token, minimize the KL divergence to the teacher's next-token distribution.
- **Exposure bias.** States the teacher reaches may be unreachable for the student; training only on teacher trajectories leaves the student unprepared for its own states.
- **On-policy distillation.** Use the student's trajectory as history and the teacher's distribution as the target, which addresses exposure bias.
- **On-policy self-distillation.** Student and teacher are the same model, but the teacher is told the answer in advance and can therefore choose better next actions. The lecture notes the bias: a teacher that knows the answer behaves differently from one that does not.

### Which tokens carry the loss

Normally the loss is computed only on the model's own actions, including chain of thought; observation tokens are masked. The lecture mentions ECHO-style work that also trains on observations, on the theory that **predicting the state of the world is itself a capability**, and a model that predicts states should choose better actions. Whether this helps depends on how informative the environment is.

## Takeaways

- Reward reliability comes before algorithm tuning: confirm the task is solvable, the verifier is trustworthy, and there is no cheat path.
- Auxiliary rewards are double-edged and need monitoring for over-optimization.
- Distillation is about fixing exposure bias, not about copying trajectories.

## Check your understanding

**1. Why does the value function condition on history rather than history plus action?**

> **Reference answer**: The value function is $V^\pi(h_t)=\mathbb{E}_{\tau\sim\pi}[R_t\mid h_t]$; it answers "how good is my current situation" — the expected return from this history under the current policy. Conditioning additionally on an action gives the action-value $Q^\pi(h_t,a_t)$, a different object; the advantage is precisely their difference, $A=Q-V$. Conditioning on history alone also pays off in practice: from one state one often scores many candidate actions, so $V$ is computed once while $Q$ would be computed per action. The lecture adds that judging is easier than generating — assessing "how am I doing" is easier to learn than "what should I do next" — which is why a discriminative head works well for $V$.

**2. What do $\lambda = 1$ and $\lambda < 1$ mean in GAE?**

> **Reference answer**: $A_t=\delta_t+\lambda\delta_{t+1}+\lambda^2\delta_{t+2}+\cdots$. With $\lambda=1$ the intermediate value terms telescope to $R_t - V(h_t)$, equivalent to estimating the advantage from the realized return of the whole trajectory minus the baseline (Monte Carlo style): unbiased but high variance, with no bootstrapping from future values. With $\lambda<1$ the value function bootstraps and future uncertainty is discounted in, lowering variance at the cost of bias when $V$ is inaccurate. The lecture notes PPO commonly uses $\lambda=1$; a discount is worth introducing only when you trust the value function or have intermediate rewards such as rubric scores.

**3. Why does a direct product of importance weights explode over a 50k-token trajectory, and how do PPO and GSPO each handle it?**

> **Reference answer**: Products of token ratios can make trajectory weights highly variable. CTPO observed roughly $\sqrt{n}$ growth in the standard deviation of the cumulative log-ratio; with independent, equal-variance terms, the variance grows linearly. PPO/GRPO’s token ratios omit the correction for prefix distribution mismatch. GSPO normalizes the sequence ratio by length to control its scale, changing the exact full-sequence importance weight. The methods discussed here also use clipping to limit updates.

**4. Why does an all-pass GRPO group produce no gradient, and which metric would you monitor?**

> **Reference answer**: GRPO's advantage is $A_i=R_i-\dfrac{1}{G}\sum_j R_j$. If a group is all-pass (or all-fail), every reward is identical, the group mean equals each $R_i$, and every $A_i=0$; the policy gradient is zero and the group yields no update. Average reward hides this — it can look high while within-group variation is nil. Monitor the fraction of samples with nonzero advantage, which directly shows how many groups actually supply signal; when a group all-fails, further separate validator errors, insufficient model capability, and insufficient exploration.

**5. Give two examples of auxiliary rewards being over-optimized, and say how you would detect it early.**

> **Reference answer**: The lecture gives two. First, GPT-5.1 was given a browser-use reward to teach browsing, and ended up opening a calculator web page even for simple arithmetic. Second, a roleplay training added a "nerd" bonus, the judge model considered "goblin" very nerdy, and the model began saying goblin constantly. Both illustrate: whatever you reward is what you get, including the parts you did not intend. To catch it early: track the auxiliary reward separately from true task success and watch for divergence (proxy rising while task metric stalls), sample and read trajectories periodically, red-team the reward for exploitable paths, and treat any sudden surge of a specific behaviour as a hypothesis that it is farming the proxy rather than solving the task.

## Connections

Lecture 9 covered RL basics and GRPO, and lecture 10 applied them to deep research. This one addresses algorithmic stability and signal quality. The next moves to systems: inference engines, trainer engines, weight synchronization, parallelism, and the design of frameworks built for agent training.
