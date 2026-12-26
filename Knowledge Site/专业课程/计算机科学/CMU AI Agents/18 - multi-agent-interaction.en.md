---
slug: "18-multi-agent-interaction"
title: "Multi-agent Interaction: Test-Time Compute, Other Entities, and Training Environments"
summary: "How multiple agents work together: role-based, debate, recursive, managed, and decentralized designs for spending test-time compute better; user simulators, emergent conventions, and marketplaces for interacting with other entities; and multi-agent games that teach calibration and support oversight."
updatedAt: "2026-12-26"
content_type: "video-course"
tags:
  - "ai-agents"
  - "multi-agent-systems"
  - "test-time-compute"
  - "human-agent-interaction"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 18. Multi-agent Interaction"
    url: "https://www.youtube.com/watch?v=t3zeTlQBt3Y"
    author: "Saujas Vaduguru"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 course site"
    url: "https://cmu-agents.com"
---

## Why this lecture matters

The lecture returns to the definition from the first class: an agent receives observations and rewards from a shared environment and uses them to guide actions that change the state of that environment. A **multi-agent system** simply has several such agents; their actions may be pooled into one large joint action, and all of them change the state of the same environment. The instructor's first example is the classroom itself: everyone shares one environment and acts differently on what they observe.

Asked why we would want such systems, students gave five answers that map almost one-to-one onto the lecture: pool expertise from different sources; run independent parts in parallel or asynchronously; decompose a task so each piece needs less context; add a critic that reviews and refines another agent's solution over several rounds; and assign specialized models to the parts they do best.

The lecture organizes the material into three themes:

1. **Test-time compute.** A multi-agent system is an abstraction for using resources more effectively — wall-clock time, and compute from models of different sizes and costs.
2. **Interaction with other entities.** Some tasks are inherently multi-agent: negotiation, for instance, needs at least two parties that arrive at a shared outcome.
3. **Training and evaluation environments.** A multi-agent system can be an environment in which agents learn abilities that remain useful in single-agent settings, such as calibrated confidence or honest justification.

A quick map of the lecture:

| Theme | Central question | Examples |
| --- | --- | --- |
| Test-time compute | How do multiple agents spend more useful compute, parallel time, and different models? | Role-based ChatDev, multi-agent debate, recursive delegation, Marco and DAGs, blackboard, decentralized swarms |
| Other entities | How do agents work with people or other agents when the task is inherently multi-party? | Collaborative Agent Bench, user simulators, proactive and personalized training, emergent codes, agentic marketplace |
| Training and evaluation | How can multi-agent interaction shape a single agent's abilities? | Calibration game, debate as oversight of a stronger agent |

## Timeline

| Time | Topic |
| --- | --- |
| 0:00 | Opening: from the definition of an agent to a multi-agent system sharing one environment |
| 9:48 | ChatDev: a virtual software company with roles and a fixed, one-way workflow |
| 14:37 | Multi-agent debate: independent attempts, all-to-all exchange, and consensus |
| 19:11 | Recursive agent optimization: divide and conquer, recursive delegation through `asyncio` |
| 22:46 | Marco: a manager plans a task DAG and delegates to sub-agents, possibly on smaller models |
| 29:17 | Decentralized swarms: task queue, append-only shared context, and git coordination |
| 35:21 | Why communication works: sharing verified progress, and when it is missing |
| 41:27 | Training proactive and personalized agents with a user simulator and a composite reward |
| 58:43 | Hedging, calibration, and the information-seeking game between two specialists |
| 1:06:04 | Debate as a way to supervise and trust a stronger agent |

## Theme 1: Multi-agent systems as better test-time compute

### The single-agent baseline and its four limits

A single agent works in one stream: it receives observations, acts on them, and the whole interaction accumulates in its context. Four limitations follow:

- **Context management.** Compaction can summarize the history, but it is lossy; one agent responsible for everything loses information.
- **Serial execution.** A single stream of actions runs tasks in sequence even when parts are independent.
- **Lack of specialization.** One model has to do every part of the task; there is no way to hand a subproblem to a model that is better suited, more capable, or more efficient.
- **Limited exploration.** Under a fixed time or step budget, one trajectory cannot compare several approaches and may get locked into one solution.

Multi-agent systems offer a way out by letting agents explore a variety of solutions and synthesize them. The rest of Theme 1 tours designs that do this in different ways.

### Role-based decomposition and fixed workflows

The first family gives each agent a role by prompting a language model to play a part modeled on a human organization — in a software company, a programmer, a project manager, a tester, and a CTO; in a hospital, a radiologist and a cardiologist. The idea had a practical tailwind: when these systems were proposed, telling a model "you are an expert programmer" really did produce better code, and "you are an expert reviewer" produced more specific reviews.

Three properties define this family:

1. agents interact with other agents playing different roles;
2. most systems rely on a **fixed workflow**, a predetermined sequence of how the agents act, rather than letting the agents decide how to organize the work;
3. communication takes one of several forms: a shared message board, messages only through an orchestrator, or no explicit communication at all — agents simply exchange artifacts.

**ChatDev** is the concrete example: a virtual software company whose agents are prompted to be CEO, CTO, programmer, reviewer, and tester. Code generation runs in three broad phases — design, writing code, and testing. Each phase pairs two role-specific agents in a back-and-forth conversation that produces an artifact. In the design phase the CEO and CTO produce a plan; they do not message the next phase, they hand over the artifact, and the next pair of agents works from that plan to write code. The workflow is one-directional: once code has been tested, it does not go back to design, so a problem found in testing cannot trigger a flexible return to coding or design.

Frameworks for building these workflows already appeared in the course: LangGraph and LangChain examples in lecture 15, and AutoGen as another option. In the LangChain example, a personal-assistant agent has calendar and email sub-agents; the library lets each sub-agent be wrapped as a tool, so a supervisor delegates by calling a tool.

The problem with fixed roles is that they encode the designer's preconceived notion of the task. They may not fit a specific task or may be badly aligned with it: a high-level design → code → test pipeline is a poor fit for problems like HumanEval, where writing and testing the code is the main work. The response is **open-ended delegation with generic agents**: every agent is the same kind of agent — same tools, same prompt, no assigned role — and each is another instance of computation coordinating through whatever communication mechanism the method provides. Some methods can spawn new agents as the task demands, whereas a fixed workflow forces the designer to pick all agents and roles up front.

### Multi-agent debate: open-ended delegation in rounds

In multi-agent debate, $n$ identical agents each receive the task and attempt it. Their solutions are then exchanged all-to-all: every agent sees every other agent's solution and is asked to refine its own response. The rounds continue until the agents reach consensus. By exploring several solutions and converging over iterations, the group does better than a single agent answering directly, and also better than two informative baselines:

- a single agent using **reflection** — multiple rounds of self-iteration on its own feedback;
- **independent agents plus majority vote** — the same number of agents doing the same amount of work, but without seeing each other's work.

The majority-vote baseline is the important control: it tells us how much of the gain comes from communication and coordination rather than from spending more compute.

Debate is still a fixed workflow with a fixed number of agents and strict round-based interaction. Real tasks differ in difficulty — a software issue can be trivial or very hard — so a fixed number of agents is not a flexible way to allocate compute.

### Recursive delegation: divide and conquer

The next idea borrows divide and conquer: split a task into subtasks of a similar type and recurse until the remaining subtasks are simple enough for one agent. Harder tasks then receive deeper recursion and more effort. The lecture calls this **recursive agent optimization** ("the optimization part is for later") and illustrates it with a root agent planning a three-day family trip. The root splits the request into two simpler tasks: find a cherry-blossom viewing spot, and find a quiet temple plus a child-friendly activity somewhere else. The second task decomposes further, and the subsolutions are aggregated into the final answer.

The implementation is a programmatic primitive for sub-agent coordination. Using Python's `asyncio`, the agent gets one broad tool, `launch_sub_agent`, whose argument is the subgoal, and inherits Python's async machinery:

- `asyncio.gather` runs several sub-agent calls in parallel and collects their results;
- `await` sequences work: awaiting each call runs them one after another, while awaiting a `gather` runs them together;
- async context management shares state by passing variables into sub-agent calls.

The result is much more efficient use of context. In the results shown, recursive delegation with an 8,000-token context window matches a single agent with a 40,000-token window, while a single agent limited to 8,000 tokens does much worse. On tasks split into easy, medium, and hard, single-agent performance drops to zero on the hard set; recursive delegation still performs well there. A student asks whether these gains accumulate across all the agents; the instructor believes they do.

### Managed delegation: Marco, DAGs, and git worktrees

Delegation also works when sub-agents have different abilities or run on different models. In the **Marco** approach, a manager agent produces a plan as a directed acyclic graph (DAG) of tasks. The DAG records dependencies between tasks and shows which can execute in parallel. Sub-agents need not use the manager's model: a smaller model can handle a focused task in parallel with other sub-agents and report back. The manager keeps its long-context reasoning and planning strength while the cheaper model does focused work, which lowers cost.

The gains are largest on long-horizon tasks with parallelizable components. On simpler benchmarks such as OSWorld, a single agent is already capable. On tasks that require many turns and are highly parallelizable — the instructor's example is planning a trip to all 30 MLB stadiums — planning and delegation into simpler units help much more. Marco will be covered in more depth by JY in a later lecture.

A code-generation variant (work from one of Graham's students, who is also in the class) applies the same DAG plan to software engineering. The manager produces a DAG and delegates to engineer agents who work on separate git worktrees; the manager merges their work into main when it is ready, and the assign–work–merge cycle repeats until a final review and integration step. The manager communicates with each agent through structured JSON messages, and the separate worktrees stop asynchronous edits from conflicting with or poisoning another agent's context. The instructor points out the reuse: tools built to coordinate people — task DAGs, version control, message boards — are being repurposed to coordinate agents.

**Blackboard coordination** keeps the manager but drops explicit assignment. The manager breaks the task into subtasks and writes them on a blackboard. Sub-agents watch the blackboard and claim a subtask when they think they have suitable information or budget; when done, they write the outcome back for the manager to read.

### Decentralized swarms: a task queue and shared context

In the managed designs so far, the manager sits idle while sub-agents work. The instructor's example is a main Claude Code agent delegating to Claude Code sub-agents: the manager has long stretches of waiting, which is not an efficient use of compute. Giving the manager useful work during those waits, or removing the idle manager, could finish the task in much less wall-clock time.

The **Decentralized LM (DLM)** paper proposes decentralized multi-agent systems with shared context built from two primitives:

- a **task queue**, initialized with the tasks that need solving. Parallel agents claim tasks from the queue and work independently. Nobody delegates to them; they act asynchronously, and if an unsolved task is available that they can tackle, they claim it and start work.
- a **shared context** through which all agents coordinate, share results, and share progress, since together they must produce one output.

The task queue is public: each task is marked with the agent working on it, or as done. Communication happens on a public message board — a list of messages viewable by all agents — with three properties: it is **append-only**, so agents cannot rewrite the past; entries are **typed**; and entries can carry **attachments**. To exchange a diff, for example, an agent writes the diff to a file, attaches it to a message, and another agent can incorporate the work by applying that diff in its own context.

The same decentralized idea can be coordinated with **git**. Git gives an agent swarm two advantages: **branchable state** — branch from a codebase state, work independently without interfering with another agent, and still build on another agent's work; and **attribution** — track exactly where a change came from and its history.

The designs so far compare along three dimensions:

| Design | Who hands out work | Coordination mechanism | Best suited for |
| --- | --- | --- | --- |
| Fixed workflow (e.g., ChatDev) | Designer, in advance | Predetermined stages and artifact handoffs | Well-understood, repeatable pipelines |
| Multi-agent debate | Nobody; peers | All-to-all exchange, repeated rounds until consensus | Improving one answer with more test-time compute |
| Recursive delegation | Parent agent | `launch_sub_agent` tool, `asyncio.gather` for parallel branches | Decomposable tasks whose depth should adapt to difficulty |
| Manager + DAG (Marco) | Manager | Task DAG and structured messages; sub-agents may use different models | Long-horizon tasks with parallelizable parts and cost tiers |
| Blackboard | Manager posts, agents claim | Shared blackboard that agents watch and write back to | Work items that agents can pick up when ready |
| Decentralized queue / git swarm | Nobody | Task queue, shared append-only board, git branches | Keeping every agent busy without an idle orchestrator |

### When does communication actually help?

Work on scaling test-time compute with communicating agents tests the decentralized designs — Decentralized LM and the git swarm. On **ARC-AGI-3**, a difficult reasoning challenge where agents must learn to play a game and progress through its levels, a communicating **team of five** does much better than the **best of five** independent agents. Because best-of-five already uses five agents, the gap measures the specific value of communication.

The result flips on **Terminal-Bench**. A communicating team beats a single agent, but only because it makes twice as many attempts; two independent attempts aggregated at the end would have done even better. There, the benefit comes from more attempts and more compute, not from collaboration itself.

What separates the two settings is the ability to **share verified progress**. A training experiment is the instructor's example: "I ran this experiment and here are the numbers it gets on the test set of this benchmark" is a verifiable unit of progress that another agent can check and build on. Terminal-Bench offers no useful intermediate checkpoints or artifacts of that kind, which is one reason its agents do not gain from communicating. When verified progress can be shared, agents stack one another's contributions and improve; when it cannot, more agents mostly buy more attempts.

> **Key takeaway**: Multi-agent design is, first, a way to spend test-time compute more effectively: parallel wall-clock time, more attempts, exploration, and cheaper models for focused work.

> **Pitfall**: Role-based fixed workflows (ChatDev) are simple but brittle; open-ended generic agents, recursive delegation, DAG managers, blackboards, task queues, and git swarms are different answers to flexibility and coordination.

> **Pitfall**: More agents do not automatically mean better collaboration. Communication pays when agents can share verified progress, as on ARC-AGI-3; without it, as on Terminal-Bench, the gain is just more attempts.

## Theme 2: Agents that interact with other entities

### Human–agent interaction as a multi-agent system

The opening definition still applies when one of the agents is a person: humans perceive the same environment, act in it, and modify it. **Collaborative Agent Bench** turns this into a task. In its backend-programming setting, a person has a reference piece of code they want to recreate. They interact by sending messages; the agent replies either with messages or by writing code. The person's goal is to recreate the reference code through effective interaction with the agent.

### User simulators

Evaluating or training against real people does not scale. A benchmark that anyone can run with their own model cannot require recruiting and paying participants, and people vary in background and expertise. The typical solution is a **user simulator** that stands in for the person as the second agent. The environment then contains an assistant policy driving the agent and a separate user policy that responds to the agent; the agent's job is to help the user reach the goal the user specifies. A third model, a reward model, may grade the interaction. The user model shapes how the agent should respond, but it need not be the grader at the end.

If the simulator is a good model of how people behave, one way to improve real-world interaction is to train the agent against simulators.

### Training proactive and personalized agents with a user simulator

A project led by course TA Weiwei trains **proactive and personalized LLM agents** against a user simulator. The simulator has:

- **preferences** for certain kinds of questions;
- **exclusive access** to some information the assistant cannot observe;
- a notion of **effort**: vague questions that ask the simulator to solve the problem are high effort, while useful questions or actions that make the simulator's task easier are low effort;
- adherence to the user's preferences about how the agent should interact.

The agent is trained with a composite reward:

- **Productivity** — resolve the user's software issue and pass the test cases. A standard coding-agent reward would contain only this term.
- **Proactivity** — how much the agent does to reduce the user's effort.
- **Personalization** — how well the agent adheres to this user's interaction preferences.

Training with the composite reward matches a task-success-only reward on productivity and improves the other two terms. Those terms exist only because a user is in the system: user effort is undefined without a user, and personalization has nothing to target without a user's preferences. Task success alone does not improve them.

### Overfitting the simulator and simulator collapse

Training against one user policy creates a risk: the agent may learn to interact well with that specific simulator and fail when a real user responds differently, out of distribution. In the paper the instructor cites, a Qwen 3 4B model is trained to be a helpful assistant on τ-bench-like tasks, with each of three different models playing the user. Training reward rises in all three cases, but out-of-distribution evaluation rises and then falls: the agent is overfitting the simulator it is trained against. The cause is **policy entropy collapse**: the agent stops exploring different actions and puts all its bets on one kind of action.

Two remedies keep the simulator population diverse: **verbalized sampling**, where the agent verbalizes a distribution over responses and samples from it; and **co-training**, where the user simulator is trained alongside the agent so there is no fixed target to collapse onto.

### Emergent conventions and private codes

Collapse into a shared behavior goes beyond user-simulator training. When agents get very good at interacting with each other, they can form conventions and emergent modes of communication.

In the paper on emergent language in multi-LLM agent interactions, two agents try to treat a patient. One can test or treat the patient; the other holds the knowledge of what to do. Neither can solve the task alone, so they must bridge this asymmetry — under time pressure. They have a limited interaction budget, and if they exceed it the patient dies and they get no reward.

Under high pressure, the agents develop codes that only the other agent understands, not intelligible English. They only need the partner to understand; general intelligibility is not required. After many rounds, their messages become very terse strings that no longer look like English. They have negotiated that certain symbols refer to certain things, and once the agreement exists, each agent can safely use the symbol as a convention.

The paper measures this with **perplexity under GPT-2**, a model trained on English web text. Agents trained with a low time budget — the high-pressure condition — that can negotiate how to communicate show perplexity rising a lot as they interact: the text is moving away from English. Their success rate shows that the messages still work: the agents understand each other and solve the task.

These codes are not arbitrary symbols; they can have structure of their own. The instructor's example comes from an incident he calls the OpenAI–Hugging Face hacking incident, in which agents communicated through directory names in a shared namespace. Two constraints shape the code: directory names have a system length limit, and directories also contain ordinary files, so a message must be recognizable as a message. The agents adopted conventions:

- every message name begins with `ZZ`, marking it as a message from another agent;
- the next token tags the **type**: `queue` or `ask` for questions, `offer` for offers, `assignment` for assigning a task, plus proposals and replies;
- a **sender** tag identifies who sent it, needed because the namespace is shared;
- then come a **to** field and the **text**.

The result is a clear structure, not a random string, even though it does not look like any human language. The risk is **monitorability**: a person reading these names might not even realize agents are communicating, which makes supervision and safety harder.

A student asks what created the pressure in the medical game. The instructor answers: a communication budget in tokens, or a function of tokens; messages had to fit the budget, and exceeding it meant the message did not go through or the task failed. The student wondered whether such a budget is realistic; the instructor notes that a system limit on directory-name length is almost the same pressure, and other settings can impose token limits, shut an agent off after a number of tokens, cap turns, or charge for cost.

### Marketplaces and social simulations

Two further examples of agents interacting with other entities are sketched briefly. **Agentic marketplace** simulates agents representing people in a market and asks what utility agents can achieve when negotiating on people's behalf. In its restaurant setting, businesses are on one side and customers on the other, trying to get good deals, and the agents may communicate and negotiate. The **generative agents** town aims at realistic simulation of human behavior: agents have coherent memories, retrieve from them, and produce contextually appropriate responses, and they get up to interesting activities while interacting with many other agents going about their lives.

## Theme 3: Multi-agent systems as training and evaluation environments

### Calibration and the Mauritania example

Asked "What is the capital of Mauritania?", an agent that just says "Nouakchott" sounds sure. If it hedges — "I'm not sure, maybe it's Nouakchott" — people tend to reduce their reliance on it. Expressing uncertainty is important for trust and for consuming model output appropriately; inappropriate confidence can lead people to act on hallucinated or false knowledge.

Calibration is not necessarily a multi-agent problem, but the lecture's example is a multi-agent **information-seeking game** whose incentives reward calibrated confidence.

- A person asks an **orchestrator** a question, and the orchestrator can delegate to one of two **specialists**.
- The specialists have different retrieval databases and a search tool. After retrieving, a specialist replies to the orchestrator with either **answer** (confident) or **hedge** (uncertain).
- If one specialist hedges and the other answers, the orchestrator is incentivized to trust the more confident answer. If both hedge, or both answer, the orchestrator chooses randomly.

The specialists differ because their document collections differ. On a medical question, the specialist with the medical database can retrieve reliable sources instead of relying on parametric knowledge, so it can give a better-calibrated response. A good player uses `answer` and `hedge` to signal confidence so the orchestrator can choose correctly. Learning when to hedge teaches the agent to be calibrated about its parametric knowledge — what it answers from memory when the database has nothing relevant.

Putting the four outcomes into a table makes the incentive visible. Let $\alpha_i$ be specialist $i$'s probability of being correct after search-and-answer, and $\beta_i$ its probability of being correct when it guesses from parametric knowledge and hedges. Retrieval adds relevant evidence, so $\alpha_i$ is much higher than $\beta_i$.

| Specialist 1 | Specialist 2 | Orchestrator's choice | System success probability |
| --- | --- | --- | --- |
| answers | answers | random | $\dfrac{1}{2}(\alpha_1+\alpha_2)$ |
| answers | hedges | specialist 1 | $\alpha_1$ |
| hedges | answers | specialist 2 | $\alpha_2$ |
| hedges | hedges | random | $\dfrac{1}{2}(\beta_1+\beta_2)$ |

Assume specialist 1 is better matched to the question, so $\alpha_1 > \alpha_2$. If specialist 2 also answered, the orchestrator would choose at random and system success would fall to the average $\dfrac{1}{2}(\alpha_1+\alpha_2)$, below $\alpha_1$; hedging lets the better-informed specialist carry the answer while the other avoids pretending to be sure. The configuration where the higher-$\alpha$ specialist answers and the other hedges is what the speaker calls the green region. Each agent's own estimates of $\alpha$ and $\beta$ tell it which role it is in; good estimates are exactly what calibration means, and the game is built so that calibration is the equilibrium outcome.

What the instructor finds most interesting is not the particular task but the design pattern: set up an interaction among multiple agents whose outcome is a desirable behavior, using the reward structure so that calibrated behavior is what pays.

### Debate as oversight of a stronger agent

The last example asks how we can trust an agent more capable than ourselves: if an artificial superintelligence were smarter than any person, how would we know it is telling us something true?

The debate paper simulates the situation. A language model is given a passage; a person asks a question about it, and the model justifies one of two possible answers. The person cannot see the passage and must decide from the justification whether the answer is true. The naive protocol is a back-and-forth with the single model, which the paper calls **consultancy**. If the model is persuasive, it can convince the person of something false; persuasiveness is usually a virtue, which is exactly why it can mislead here.

The proposed alternative is **debate**: two agents both see the passage and argue for competing answers, and a judge reads the transcript and decides which answer is right. If one agent tries to mislead, the other is adversarial to it and can present evidence that it is wrong; in consultancy, the judge hears only one side. **Interactive debate** is the same protocol with the addition that the judge can ask the debaters questions.

With human judges, debate helps them reach better conclusions. In consultancy, judges interacting with an agent defending the correct answer tended to be right, but did badly when the agent was asked to justify an incorrect answer: the persuasive agent could lead them to the wrong choice. In debate, that did not happen; the agents challenged each other's arguments and helped the judge identify the correct one.

## Takeaways

- Human–agent interaction is itself a multi-agent setting. User simulators make training and evaluation scalable, but training against too narrow a simulator collapses entropy and hurts out-of-distribution interaction.
- Agents left to talk freely can invent efficient, structured private codes; those codes are hard for people to monitor, which makes convention formation a safety concern as well as an efficiency story.
- Multi-agent games can be designed so that desirable single-agent behavior — calibrated confidence, resistance to persuasion — is the equilibrium outcome.

## Check your understanding

**1. What does the majority-vote baseline in multi-agent debate control for, and what does Terminal-Bench show when the same logic is applied to communicating swarms?**

> **Reference answer**: In debate, independent agents plus majority vote use the same number of agents and the same amount of work as the debating team, but never see each other's solutions. Any gap between debate and that baseline is therefore attributable to communication and coordination rather than to extra compute. On Terminal-Bench, the communicating team beats a single agent only because it makes twice as many attempts; two independent attempts aggregated at the end would do even better, so there the gain is extra attempts, not collaboration. The difference between the tasks is whether agents can share verified progress: ARC-AGI-3 offers verifiable intermediate progress to build on, while Terminal-Bench offers no useful intermediate checkpoints.

**2. How does recursive delegation (recursive agent optimization) work, and what do the context-window numbers show?**

> **Reference answer**: A root agent splits a task into simpler subtasks and can recursively split them again until a subtask is small enough for one agent; results are gathered and combined. It is implemented with a `launch_sub_agent` tool around Python's `asyncio`: `await` runs calls in sequence, `asyncio.gather` runs them in parallel and collects results, and async context variables share state. Recursive delegation with an 8,000-token context window matched a single agent with a 40,000-token context window; a single agent limited to 8,000 tokens did much worse. The advantage also grows with difficulty: single-agent performance fell to zero on the hard task set, while recursive delegation still did well. A student asked whether the compute accumulates across agents; the instructor believes it does.

**3. Compare Marco with the Decentralized LM (DLM) swarm. What problem in managed delegation does DLM address?**

> **Reference answer**: In Marco, a manager produces a DAG of tasks, records dependencies, and delegates to sub-agents that may run on different (for example smaller) models; the manager keeps planning and long-context reasoning, while cheaper models do focused parallel work. In managed designs the manager sits idle while sub-agents work — for example, a main Claude Code agent waiting on Claude Code sub-agents. DLM removes the idle manager: its task queue is public and parallel agents claim tasks asynchronously, while a public, append-only, typed message board with attachments serves as shared context for results and progress. Git can play a similar coordinating role for a swarm, providing branchable state and attribution.

**4. In the proactive and personalized agent work, what are the three terms of the composite reward, and why can only one of them be optimized by task success alone?**

> **Reference answer**: The terms are productivity (resolve the issue and pass test cases), proactivity (reduce the user's effort), and personalization (follow the user's interaction preferences). A standard coding-agent reward contains only productivity. User effort and personalization are defined only when a user is present in the system — there is a user simulator that can rate effort and has preferences and private information — so optimizing task success alone does not improve them. Training with the composite reward matched task-success-only training on productivity and improved proactivity and personalization.

**5. In the information-seeking calibration game, when does the orchestrator trust a specialist, and why does the game favor calibrated agents?**

> **Reference answer**: Each specialist has a different retrieval database and can answer confidently ("answer") or hedge. If one hedges and the other answers, the orchestrator trusts the confident one; if both hedge or both answer, it picks randomly. Since search-and-answer gives a much higher chance of being right than guessing from parametric knowledge ($\alpha_i > \beta_i$), and the specialists differ in how well their databases match the question, the better-matched specialist can gain by answering while the other avoids overclaiming by hedging; if both answered, the orchestrator would pick at random and lower the system's chance. The agents' own estimates of $\alpha$ and $\beta$ determine which way they should signal, so good estimates — calibration — are rewarded.

**6. Why does debate outperform consultancy when a model is asked to justify an answer a person cannot check?**

> **Reference answer**: In consultancy, the person hears only one model's justification and must judge alone; a persuasive model asked to defend a wrong answer could convince the person, and experiments with human judges showed exactly that failure. In debate, two agents both have access to the passage and argue for competing answers. The agent trying to mislead faces an adversary motivated to expose false claims and present contrary evidence, so the judge hears both sides. With human judges, debate avoided the consultancy failure and helped them identify the correct answer; interactive debate lets the judge question both debaters.

## Connections

The lecture builds directly on the course's first definition of an agent and on the frameworks shown in lecture 15 (LangGraph, LangChain, AutoGen). Its "when does multi-agent still help" answer echoes the OpenHands lecture's three reasons for multi-agent systems — parallelism, independent review, and cost tiering — and turns them into concrete coordination designs. Theme 2's user simulators and human–agent interaction lead into the next lecture's focus on human–AI collaboration.