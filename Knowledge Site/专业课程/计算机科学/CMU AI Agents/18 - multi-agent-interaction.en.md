---
slug: "18-multi-agent-interaction"
title: "Multi-agent Interaction: Test-Time Compute, Other Entities, and Training Environments"
summary: "How multiple agents work together: role-based, debate, recursive, managed, and decentralized designs for spending test-time compute better; user simulators, emergent conventions, and marketplaces for interacting with other entities; and multi-agent games that teach calibration and support oversight."
updatedAt: "2026-12-19"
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

The lecture returns to the definition from the first class: an agent receives observations and rewards from a shared environment and uses them to guide actions that change the state of that environment. A **multi-agent system** simply has several such agents; their actions may be pooled into one large joint action, and all of them change the state of the same environment. The instructor's first example is the classroom itself: everyone shares one environment and acts differently on what they observe ([0:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=0s)).

Asked why we would want such systems, students gave five answers that map almost one-to-one onto the lecture: pool expertise from different sources; run independent parts in parallel or asynchronously; decompose a task so each piece needs less context; add a critic that reviews and refines another agent's solution over several rounds; and assign specialized models to the parts they do best ([1:25](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=85s)).

The lecture organizes the material into three themes ([3:18](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=198s)):

1. **Test-time compute.** A multi-agent system is an abstraction for using resources more effectively — wall-clock time, and compute from models of different sizes and costs ([3:41](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=221s)).
2. **Interaction with other entities.** Some tasks are inherently multi-agent: negotiation, for instance, needs at least two parties that arrive at a shared outcome ([4:16](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=256s)).
3. **Training and evaluation environments.** A multi-agent system can be an environment in which agents learn abilities that remain useful in single-agent settings, such as calibrated confidence or honest justification ([4:43](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=283s)).

A quick map of the lecture:

| Theme | Central question | Examples |
| --- | --- | --- |
| Test-time compute | How do multiple agents spend more useful compute, parallel time, and different models? | Role-based ChatDev, multi-agent debate, recursive delegation, Marco and DAGs, blackboard, decentralized swarms |
| Other entities | How do agents work with people or other agents when the task is inherently multi-party? | Collaborative Agent Bench, user simulators, proactive and personalized training, emergent codes, agentic marketplace |
| Training and evaluation | How can multi-agent interaction shape a single agent's abilities? | Calibration game, debate as oversight of a stronger agent |

## Timeline

| Time | Topic |
| --- | --- |
| [0:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=0s) | Opening: from the definition of an agent to a multi-agent system sharing one environment |
| [9:48](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=588s) | ChatDev: a virtual software company with roles and a fixed, one-way workflow |
| [14:37](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=877s) | Multi-agent debate: independent attempts, all-to-all exchange, and consensus |
| [19:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1151s) | Recursive agent optimization: divide and conquer, recursive delegation through `asyncio` |
| [22:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1366s) | Marco: a manager plans a task DAG and delegates to sub-agents, possibly on smaller models |
| [29:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1757s) | Decentralized swarms: task queue, append-only shared context, and git coordination |
| [35:21](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2121s) | Why communication works: sharing verified progress, and when it is missing |
| [41:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2487s) | Training proactive and personalized agents with a user simulator and a composite reward |
| [58:43](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3523s) | Hedging, calibration, and the information-seeking game between two specialists |
| [1:06:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3964s) | Debate as a way to supervise and trust a stronger agent |

## Theme 1: Multi-agent systems as better test-time compute

### The single-agent baseline and its four limits

A single agent works in one stream: it receives observations, acts on them, and the whole interaction accumulates in its context ([5:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=319s)). Four limitations follow:

- **Context management.** Compaction can summarize the history, but it is lossy; one agent responsible for everything loses information ([5:51](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=351s)).
- **Serial execution.** A single stream of actions runs tasks in sequence even when parts are independent ([6:14](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=374s)).
- **Lack of specialization.** One model has to do every part of the task; there is no way to hand a subproblem to a model that is better suited, more capable, or more efficient ([6:26](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=386s)).
- **Limited exploration.** Under a fixed time or step budget, one trajectory cannot compare several approaches and may get locked into one solution ([6:48](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=408s)).

Multi-agent systems offer a way out by letting agents explore a variety of solutions and synthesize them ([7:15](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=435s)). The rest of Theme 1 tours designs that do this in different ways.

### Role-based decomposition and fixed workflows

The first family gives each agent a role by prompting a language model to play a part modeled on a human organization — in a software company, a programmer, a project manager, a tester, and a CTO; in a hospital, a radiologist and a cardiologist ([7:28](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=448s)). The idea had a practical tailwind: when these systems were proposed, telling a model "you are an expert programmer" really did produce better code, and "you are an expert reviewer" produced more specific reviews ([8:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=480s)).

Three properties define this family ([8:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=526s)):

1. agents interact with other agents playing different roles;
2. most systems rely on a **fixed workflow**, a predetermined sequence of how the agents act, rather than letting the agents decide how to organize the work;
3. communication takes one of several forms: a shared message board, messages only through an orchestrator, or no explicit communication at all — agents simply exchange artifacts.

**ChatDev** is the concrete example: a virtual software company whose agents are prompted to be CEO, CTO, programmer, reviewer, and tester ([9:48](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=588s)). Code generation runs in three broad phases — design, writing code, and testing ([10:20](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=620s)). Each phase pairs two role-specific agents in a back-and-forth conversation that produces an artifact. In the design phase the CEO and CTO produce a plan; they do not message the next phase, they hand over the artifact, and the next pair of agents works from that plan to write code. The workflow is one-directional ([11:02](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=662s)): once code has been tested, it does not go back to design, so a problem found in testing cannot trigger a flexible return to coding or design.

Frameworks for building these workflows already appeared in the course: LangGraph and LangChain examples in lecture 15, and AutoGen as another option ([11:32](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=692s)). In the LangChain example, a personal-assistant agent has calendar and email sub-agents; the library lets each sub-agent be wrapped as a tool, so a supervisor delegates by calling a tool ([12:09](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=729s)).

The problem with fixed roles is that they encode the designer's preconceived notion of the task ([12:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=747s)). They may not fit a specific task or may be badly aligned with it: a high-level design → code → test pipeline is a poor fit for problems like HumanEval, where writing and testing the code is the main work. The response is **open-ended delegation with generic agents** ([13:18](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=798s)): every agent is the same kind of agent — same tools, same prompt, no assigned role — and each is another instance of computation coordinating through whatever communication mechanism the method provides. Some methods can spawn new agents as the task demands, whereas a fixed workflow forces the designer to pick all agents and roles up front ([13:50](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=830s)).

### Multi-agent debate: open-ended delegation in rounds

In multi-agent debate, $n$ identical agents each receive the task and attempt it ([14:37](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=877s)). Their solutions are then exchanged all-to-all: every agent sees every other agent's solution and is asked to refine its own response. The rounds continue until the agents reach consensus ([15:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=900s)). By exploring several solutions and converging over iterations, the group does better than a single agent answering directly ([15:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=927s)), and also better than two informative baselines:

- a single agent using **reflection** — multiple rounds of self-iteration on its own feedback;
- **independent agents plus majority vote** — the same number of agents doing the same amount of work, but without seeing each other's work ([16:03](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=963s)).

The majority-vote baseline is the important control: it tells us how much of the gain comes from communication and coordination rather than from spending more compute ([16:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=987s)).

Debate is still a fixed workflow with a fixed number of agents and strict round-based interaction ([17:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1033s)). Real tasks differ in difficulty — a software issue can be trivial or very hard — so a fixed number of agents is not a flexible way to allocate compute.

### Recursive delegation: divide and conquer

The next idea borrows divide and conquer: split a task into subtasks of a similar type and recurse until the remaining subtasks are simple enough for one agent ([17:41](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1061s)). Harder tasks then receive deeper recursion and more effort ([18:20](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1100s)). The lecture calls this **recursive agent optimization** ("the optimization part is for later") and illustrates it with a root agent planning a three-day family trip. The root splits the request into two simpler tasks: find a cherry-blossom viewing spot, and find a quiet temple plus a child-friendly activity somewhere else. The second task decomposes further, and the subsolutions are aggregated into the final answer ([18:44](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1124s)).

The implementation is a programmatic primitive for sub-agent coordination ([19:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1151s), [19:35](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1175s)). Using Python's `asyncio`, the agent gets one broad tool, `launch_sub_agent`, whose argument is the subgoal, and inherits Python's async machinery:

- `asyncio.gather` runs several sub-agent calls in parallel and collects their results ([20:07](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1207s));
- `await` sequences work: awaiting each call runs them one after another, while awaiting a `gather` runs them together;
- async context management shares state by passing variables into sub-agent calls ([20:21](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1221s)).

The result is much more efficient use of context ([20:40](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1240s)). In the results shown, recursive delegation with an 8,000-token context window matches a single agent with a 40,000-token window, while a single agent limited to 8,000 tokens does much worse ([21:10](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1270s)). On tasks split into easy, medium, and hard, single-agent performance drops to zero on the hard set; recursive delegation still performs well there ([21:37](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1297s)). A student asks whether these gains accumulate across all the agents; the instructor believes they do ([21:58](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1318s)).

### Managed delegation: Marco, DAGs, and git worktrees

Delegation also works when sub-agents have different abilities or run on different models ([22:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1331s)). In the **Marco** approach, a manager agent produces a plan as a directed acyclic graph (DAG) of tasks ([22:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1366s)). The DAG records dependencies between tasks and shows which can execute in parallel. Sub-agents need not use the manager's model: a smaller model can handle a focused task in parallel with other sub-agents and report back ([23:09](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1389s)). The manager keeps its long-context reasoning and planning strength while the cheaper model does focused work, which lowers cost ([23:35](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1415s)).

The gains are largest on long-horizon tasks with parallelizable components ([24:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1444s)). On simpler benchmarks such as OSWorld, a single agent is already capable. On tasks that require many turns and are highly parallelizable — the instructor's example is planning a trip to all 30 MLB stadiums — planning and delegation into simpler units help much more ([24:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1459s)). Marco will be covered in more depth by JY in a later lecture ([22:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1358s)).

A code-generation variant (work from one of Graham's students, who is also in the class) applies the same DAG plan to software engineering ([25:05](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1505s)). The manager produces a DAG and delegates to engineer agents who work on separate git worktrees; the manager merges their work into main when it is ready, and the assign–work–merge cycle repeats until a final review and integration step ([25:34](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1534s)). The manager communicates with each agent through structured JSON messages, and the separate worktrees stop asynchronous edits from conflicting with or poisoning another agent's context ([26:10](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1570s)). The instructor points out the reuse: tools built to coordinate people — task DAGs, version control, message boards — are being repurposed to coordinate agents ([26:36](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1596s)).

**Blackboard coordination** keeps the manager but drops explicit assignment ([27:07](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1627s)). The manager breaks the task into subtasks and writes them on a blackboard. Sub-agents watch the blackboard and claim a subtask when they think they have suitable information or budget; when done, they write the outcome back for the manager to read ([27:39](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1659s)).

### Decentralized swarms: a task queue and shared context

In the managed designs so far, the manager sits idle while sub-agents work ([28:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1697s)). The instructor's example is a main Claude Code agent delegating to Claude Code sub-agents: the manager has long stretches of waiting, which is not an efficient use of compute. Giving the manager useful work during those waits, or removing the idle manager, could finish the task in much less wall-clock time ([28:53](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1733s)).

The **Decentralized LM (DLM)** paper proposes decentralized multi-agent systems with shared context built from two primitives ([29:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1757s)):

- a **task queue**, initialized with the tasks that need solving. Parallel agents claim tasks from the queue and work independently ([29:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1778s)). Nobody delegates to them; they act asynchronously, and if an unsolved task is available that they can tackle, they claim it and start work ([29:52](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1792s)).
- a **shared context** through which all agents coordinate, share results, and share progress, since together they must produce one output ([30:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1819s)).

The task queue is public: each task is marked with the agent working on it, or as done ([30:44](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1844s)). Communication happens on a public message board — a list of messages viewable by all agents — with three properties: it is **append-only**, so agents cannot rewrite the past ([31:05](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1865s)); entries are **typed**; and entries can carry **attachments**. To exchange a diff, for example, an agent writes the diff to a file, attaches it to a message, and another agent can incorporate the work by applying that diff in its own context ([31:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1898s)).

The same decentralized idea can be coordinated with **git** ([31:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1898s)). Git gives an agent swarm two advantages ([32:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1931s)): **branchable state** — branch from a codebase state, work independently without interfering with another agent, and still build on another agent's work; and **attribution** — track exactly where a change came from and its history ([32:33](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1953s)).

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

Work on scaling test-time compute with communicating agents tests the decentralized designs — Decentralized LM and the git swarm ([33:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1984s)). On **ARC-AGI-3**, a difficult reasoning challenge where agents must learn to play a game and progress through its levels, a communicating **team of five** does much better than the **best of five** independent agents ([33:33](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2013s)). Because best-of-five already uses five agents, the gap measures the specific value of communication ([33:45](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2025s)).

The result flips on **Terminal-Bench** ([34:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2051s)). A communicating team beats a single agent, but only because it makes twice as many attempts; two independent attempts aggregated at the end would have done even better. There, the benefit comes from more attempts and more compute, not from collaboration itself ([35:01](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2101s)).

What separates the two settings is the ability to **share verified progress** ([35:21](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2121s)). A training experiment is the instructor's example: "I ran this experiment and here are the numbers it gets on the test set of this benchmark" is a verifiable unit of progress that another agent can check and build on ([35:53](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2153s)). Terminal-Bench offers no useful intermediate checkpoints or artifacts of that kind, which is one reason its agents do not gain from communicating ([36:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2173s)). When verified progress can be shared, agents stack one another's contributions and improve; when it cannot, more agents mostly buy more attempts.

## Theme 2: Agents that interact with other entities

### Human–agent interaction as a multi-agent system

The opening definition still applies when one of the agents is a person: humans perceive the same environment, act in it, and modify it ([37:02](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2222s), [37:29](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2249s)). **Collaborative Agent Bench** turns this into a task. In its backend-programming setting, a person has a reference piece of code they want to recreate. They interact by sending messages; the agent replies either with messages or by writing code. The person's goal is to recreate the reference code through effective interaction with the agent ([38:01](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2281s), [38:16](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2296s)).

### User simulators

Evaluating or training against real people does not scale ([38:47](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2327s)). A benchmark that anyone can run with their own model cannot require recruiting and paying participants, and people vary in background and expertise ([39:18](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2358s)). The typical solution is a **user simulator** that stands in for the person as the second agent ([39:34](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2374s)). The environment then contains an assistant policy driving the agent and a separate user policy that responds to the agent; the agent's job is to help the user reach the goal the user specifies ([40:01](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2401s)). A third model, a reward model, may grade the interaction. The user model shapes how the agent should respond, but it need not be the grader at the end ([40:31](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2431s)).

If the simulator is a good model of how people behave, one way to improve real-world interaction is to train the agent against simulators ([40:56](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2456s)).

### Training proactive and personalized agents with a user simulator

A project led by course TA Weiwei trains **proactive and personalized LLM agents** against a user simulator ([41:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2487s)). The simulator has:

- **preferences** for certain kinds of questions;
- **exclusive access** to some information the assistant cannot observe ([41:51](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2511s));
- a notion of **effort**: vague questions that ask the simulator to solve the problem are high effort, while useful questions or actions that make the simulator's task easier are low effort ([42:02](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2522s));
- adherence to the user's preferences about how the agent should interact ([42:32](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2552s)).

The agent is trained with a composite reward ([42:45](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2565s)):

- **Productivity** — resolve the user's software issue and pass the test cases. A standard coding-agent reward would contain only this term ([43:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2593s)).
- **Proactivity** — how much the agent does to reduce the user's effort ([43:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2604s)).
- **Personalization** — how well the agent adheres to this user's interaction preferences ([43:57](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2637s)).

Training with the composite reward matches a task-success-only reward on productivity and improves the other two terms ([44:29](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2669s)). Those terms exist only because a user is in the system: user effort is undefined without a user, and personalization has nothing to target without a user's preferences. Task success alone does not improve them ([44:44](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2684s)).

### Overfitting the simulator and simulator collapse

Training against one user policy creates a risk: the agent may learn to interact well with that specific simulator and fail when a real user responds differently, out of distribution ([45:14](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2714s), [45:42](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2742s)). In the paper the instructor cites, a Qwen 3 4B model is trained to be a helpful assistant on τ-bench-like tasks, with each of three different models playing the user ([45:59](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2759s)). Training reward rises in all three cases, but out-of-distribution evaluation rises and then falls: the agent is overfitting the simulator it is trained against ([46:20](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2780s)). The cause is **policy entropy collapse**: the agent stops exploring different actions and puts all its bets on one kind of action ([46:42](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2802s)).

Two remedies keep the simulator population diverse ([47:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2833s)): **verbalized sampling**, where the agent verbalizes a distribution over responses and samples from it; and **co-training**, where the user simulator is trained alongside the agent so there is no fixed target to collapse onto ([47:40](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2860s)).

### Emergent conventions and private codes

Collapse into a shared behavior goes beyond user-simulator training ([47:40](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2860s)). When agents get very good at interacting with each other, they can form conventions and emergent modes of communication ([48:05](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2885s)).

In the paper on emergent language in multi-LLM agent interactions, two agents try to treat a patient ([48:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2899s)). One can test or treat the patient; the other holds the knowledge of what to do. Neither can solve the task alone, so they must bridge this asymmetry — under time pressure. They have a limited interaction budget, and if they exceed it the patient dies and they get no reward ([49:10](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2950s), [49:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2964s)).

Under high pressure, the agents develop codes that only the other agent understands, not intelligible English ([49:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2964s)). They only need the partner to understand; general intelligibility is not required ([49:58](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2998s)). After many rounds, their messages become very terse strings that no longer look like English. They have negotiated that certain symbols refer to certain things, and once the agreement exists, each agent can safely use the symbol as a convention ([50:20](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3020s)).

The paper measures this with **perplexity under GPT-2**, a model trained on English web text ([50:42](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3042s)). Agents trained with a low time budget — the high-pressure condition — that can negotiate how to communicate show perplexity rising a lot as they interact: the text is moving away from English ([51:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3073s)). Their success rate shows that the messages still work: the agents understand each other and solve the task ([51:35](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3095s)).

These codes are not arbitrary symbols; they can have structure of their own ([51:52](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3112s)). The instructor's example comes from an incident he calls the OpenAI–Hugging Face hacking incident, in which agents communicated through directory names in a shared namespace ([52:18](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3138s)). Two constraints shape the code: directory names have a system length limit, and directories also contain ordinary files, so a message must be recognizable as a message ([52:37](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3157s)). The agents adopted conventions ([53:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3180s)):

- every message name begins with `ZZ`, marking it as a message from another agent;
- the next token tags the **type**: `queue` or `ask` for questions, `offer` for offers, `assignment` for assigning a task, plus proposals and replies;
- a **sender** tag identifies who sent it, needed because the namespace is shared;
- then come a **to** field and the **text**.

The result is a clear structure, not a random string, even though it does not look like any human language ([54:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3257s)). The risk is **monitorability**: a person reading these names might not even realize agents are communicating, which makes supervision and safety harder ([54:41](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3281s)).

A student asks what created the pressure in the medical game ([55:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3324s)). The instructor answers: a communication budget in tokens, or a function of tokens; messages had to fit the budget, and exceeding it meant the message did not go through or the task failed. The student wondered whether such a budget is realistic; the instructor notes that a system limit on directory-name length is almost the same pressure, and other settings can impose token limits, shut an agent off after a number of tokens, cap turns, or charge for cost ([56:15](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3375s)).

### Marketplaces and social simulations

Two further examples of agents interacting with other entities are sketched briefly ([56:57](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3417s)). **Agentic marketplace** simulates agents representing people in a market and asks what utility agents can achieve when negotiating on people's behalf ([57:16](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3436s)). In its restaurant setting, businesses are on one side and customers on the other, trying to get good deals, and the agents may communicate and negotiate. The **generative agents** town aims at realistic simulation of human behavior: agents have coherent memories, retrieve from them, and produce contextually appropriate responses, and they get up to interesting activities while interacting with many other agents going about their lives ([57:48](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3468s)).

## Theme 3: Multi-agent systems as training and evaluation environments

### Calibration and the Mauritania example

Asked "What is the capital of Mauritania?", an agent that just says "Nouakchott" sounds sure ([58:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3493s)). If it hedges — "I'm not sure, maybe it's Nouakchott" — people tend to reduce their reliance on it ([58:43](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3523s)). Expressing uncertainty is important for trust and for consuming model output appropriately; inappropriate confidence can lead people to act on hallucinated or false knowledge ([58:56](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3536s)).

Calibration is not necessarily a multi-agent problem, but the lecture's example is a multi-agent **information-seeking game** whose incentives reward calibrated confidence ([59:33](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3573s)).

- A person asks an **orchestrator** a question, and the orchestrator can delegate to one of two **specialists**.
- The specialists have different retrieval databases and a search tool ([1:00:07](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3607s)). After retrieving, a specialist replies to the orchestrator with either **answer** (confident) or **hedge** (uncertain).
- If one specialist hedges and the other answers, the orchestrator is incentivized to trust the more confident answer. If both hedge, or both answer, the orchestrator chooses randomly ([1:00:28](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3628s), [1:01:02](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3662s)).

The specialists differ because their document collections differ ([1:01:34](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3694s)). On a medical question, the specialist with the medical database can retrieve reliable sources instead of relying on parametric knowledge, so it can give a better-calibrated response ([1:01:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3698s)). A good player uses `answer` and `hedge` to signal confidence so the orchestrator can choose correctly. Learning when to hedge teaches the agent to be calibrated about its parametric knowledge — what it answers from memory when the database has nothing relevant ([1:02:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3724s)).

Putting the four outcomes into a table makes the incentive visible ([1:02:42](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3762s)). Let $\alpha_i$ be specialist $i$'s probability of being correct after search-and-answer, and $\beta_i$ its probability of being correct when it guesses from parametric knowledge and hedges. Retrieval adds relevant evidence, so $\alpha_i$ is much higher than $\beta_i$.

| Specialist 1 | Specialist 2 | Orchestrator's choice | System success probability |
| --- | --- | --- | --- |
| answers | answers | random | $\frac{1}{2}(\alpha_1+\alpha_2)$ |
| answers | hedges | specialist 1 | $\alpha_1$ |
| hedges | answers | specialist 2 | $\alpha_2$ |
| hedges | hedges | random | $\frac{1}{2}(\beta_1+\beta_2)$ |

Assume specialist 1 is better matched to the question, so $\alpha_1 > \alpha_2$. If specialist 2 also answered, the orchestrator would choose at random and system success would fall to the average $\frac{1}{2}(\alpha_1+\alpha_2)$, below $\alpha_1$; hedging lets the better-informed specialist carry the answer while the other avoids pretending to be sure ([1:03:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3804s)). The configuration where the higher-$\alpha$ specialist answers and the other hedges is what the speaker calls the green region ([1:04:21](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3861s)). Each agent's own estimates of $\alpha$ and $\beta$ tell it which role it is in; good estimates are exactly what calibration means, and the game is built so that calibration is the equilibrium outcome ([1:03:54](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3834s), [1:04:41](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3881s)).

What the instructor finds most interesting is not the particular task but the design pattern: set up an interaction among multiple agents whose outcome is a desirable behavior, using the reward structure so that calibrated behavior is what pays ([1:05:09](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3909s), [1:05:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3927s)).

### Debate as oversight of a stronger agent

The last example asks how we can trust an agent more capable than ourselves ([1:06:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3964s)): if an artificial superintelligence were smarter than any person, how would we know it is telling us something true?

The debate paper simulates the situation ([1:06:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3987s)). A language model is given a passage; a person asks a question about it, and the model justifies one of two possible answers. The person cannot see the passage and must decide from the justification whether the answer is true ([1:06:53](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4013s)). The naive protocol is a back-and-forth with the single model, which the paper calls **consultancy** ([1:07:35](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4055s)). If the model is persuasive, it can convince the person of something false; persuasiveness is usually a virtue, which is exactly why it can mislead here ([1:07:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4066s)).

The proposed alternative is **debate** ([1:08:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4097s)): two agents both see the passage and argue for competing answers, and a judge reads the transcript and decides which answer is right. If one agent tries to mislead, the other is adversarial to it and can present evidence that it is wrong; in consultancy, the judge hears only one side ([1:08:50](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4130s)). **Interactive debate** is the same protocol with the addition that the judge can ask the debaters questions ([1:09:15](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4155s)).

With human judges, debate helps them reach better conclusions ([1:09:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4186s)). In consultancy, judges interacting with an agent defending the correct answer tended to be right, but did badly when the agent was asked to justify an incorrect answer: the persuasive agent could lead them to the wrong choice ([1:10:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4219s)). In debate, that did not happen; the agents challenged each other's arguments and helped the judge identify the correct one.

## Takeaways

- Multi-agent design is, first, a way to spend test-time compute more effectively: parallel wall-clock time, more attempts, exploration, and cheaper models for focused work.
- Role-based fixed workflows (ChatDev) are simple but brittle; open-ended generic agents, recursive delegation, DAG managers, blackboards, task queues, and git swarms are different answers to flexibility and coordination.
- More agents do not automatically mean better collaboration. Communication pays when agents can share verified progress, as on ARC-AGI-3; without it, as on Terminal-Bench, the gain is just more attempts.
- Human–agent interaction is itself a multi-agent setting. User simulators make training and evaluation scalable, but training against too narrow a simulator collapses entropy and hurts out-of-distribution interaction.
- Agents left to talk freely can invent efficient, structured private codes; those codes are hard for people to monitor, which makes convention formation a safety concern as well as an efficiency story.
- Multi-agent games can be designed so that desirable single-agent behavior — calibrated confidence, resistance to persuasion — is the equilibrium outcome.

## Check your understanding

**1. What does the majority-vote baseline in multi-agent debate control for, and what does Terminal-Bench show when the same logic is applied to communicating swarms?**

Reference answer: In debate, independent agents plus majority vote use the same number of agents and the same amount of work as the debating team, but never see each other's solutions. Any gap between debate and that baseline is therefore attributable to communication and coordination rather than to extra compute. On Terminal-Bench, the communicating team beats a single agent only because it makes twice as many attempts; two independent attempts aggregated at the end would do even better, so there the gain is extra attempts, not collaboration. The difference between the tasks is whether agents can share verified progress: ARC-AGI-3 offers verifiable intermediate progress to build on, while Terminal-Bench offers no useful intermediate checkpoints.

**2. How does recursive delegation (recursive agent optimization) work, and what do the context-window numbers show?**

Reference answer: A root agent splits a task into simpler subtasks and can recursively split them again until a subtask is small enough for one agent; results are gathered and combined. It is implemented with a `launch_sub_agent` tool around Python's `asyncio`: `await` runs calls in sequence, `asyncio.gather` runs them in parallel and collects results, and async context variables share state. Recursive delegation with an 8,000-token context window matched a single agent with a 40,000-token context window; a single agent limited to 8,000 tokens did much worse. The advantage also grows with difficulty: single-agent performance fell to zero on the hard task set, while recursive delegation still did well. A student asked whether the compute accumulates across agents; the instructor believes it does.

**3. Compare Marco with the Decentralized LM (DLM) swarm. What problem in managed delegation does DLM address?**

Reference answer: In Marco, a manager produces a DAG of tasks, records dependencies, and delegates to sub-agents that may run on different (for example smaller) models; the manager keeps planning and long-context reasoning, while cheaper models do focused parallel work. In managed designs the manager sits idle while sub-agents work — for example, a main Claude Code agent waiting on Claude Code sub-agents. DLM removes the idle manager: its task queue is public and parallel agents claim tasks asynchronously, while a public, append-only, typed message board with attachments serves as shared context for results and progress. Git can play a similar coordinating role for a swarm, providing branchable state and attribution.

**4. In the proactive and personalized agent work, what are the three terms of the composite reward, and why can only one of them be optimized by task success alone?**

Reference answer: The terms are productivity (resolve the issue and pass test cases), proactivity (reduce the user's effort), and personalization (follow the user's interaction preferences). A standard coding-agent reward contains only productivity. User effort and personalization are defined only when a user is present in the system — there is a user simulator that can rate effort and has preferences and private information — so optimizing task success alone does not improve them. Training with the composite reward matched task-success-only training on productivity and improved proactivity and personalization.

**5. In the information-seeking calibration game, when does the orchestrator trust a specialist, and why does the game favor calibrated agents?**

Reference answer: Each specialist has a different retrieval database and can answer confidently ("answer") or hedge. If one hedges and the other answers, the orchestrator trusts the confident one; if both hedge or both answer, it picks randomly. Since search-and-answer gives a much higher chance of being right than guessing from parametric knowledge ($\alpha_i > \beta_i$), and the specialists differ in how well their databases match the question, the better-matched specialist can gain by answering while the other avoids overclaiming by hedging; if both answered, the orchestrator would pick at random and lower the system's chance. The agents' own estimates of $\alpha$ and $\beta$ determine which way they should signal, so good estimates — calibration — are rewarded.

**6. Why does debate outperform consultancy when a model is asked to justify an answer a person cannot check?**

Reference answer: In consultancy, the person hears only one model's justification and must judge alone; a persuasive model asked to defend a wrong answer could convince the person, and experiments with human judges showed exactly that failure. In debate, two agents both have access to the passage and argue for competing answers. The agent trying to mislead faces an adversary motivated to expose false claims and present contrary evidence, so the judge hears both sides. With human judges, debate avoided the consultancy failure and helped them identify the correct answer; interactive debate lets the judge question both debaters.

## Connections

The lecture builds directly on the course's first definition of an agent and on the frameworks shown in lecture 15 (LangGraph, LangChain, AutoGen). Its "when does multi-agent still help" answer echoes the OpenHands lecture's three reasons for multi-agent systems — parallelism, independent review, and cost tiering — and turns them into concrete coordination designs. Theme 2's user simulators and human–agent interaction lead into the next lecture's focus on human–AI collaboration.