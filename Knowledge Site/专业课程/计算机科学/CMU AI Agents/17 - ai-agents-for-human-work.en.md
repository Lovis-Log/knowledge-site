---
slug: "17-ai-agents-for-human-work"
title: "AI Agents for Human Work: Tasks, Environments, Evaluation, and the Future of Work"
summary: "A reality check on agent capability against the actual distribution of human work: how benchmarks are built from O*NET, freelance markets and computer-use traces, how environments and rubrics are constructed, why evaluation of fuzzy work remains hard, and what lies beyond correctness for the future of work."
updatedAt: "2026-12-26"
content_type: "video-course"
tags:
  - "ai-agents"
  - "human-ai-collaboration"
  - "evaluation"
  - "future-of-work"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 17. AI Agents for Human Work"
    url: "https://www.youtube.com/watch?v=rhj9AdsWDYM"
    author: "Zora Wang"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 course site"
    url: "https://cmu-agents.com"
---

## What this lecture is about

The lecture (by Zora Wang) starts from headlines and benchmark charts claiming that agents are taking over human work, and asks for a reality check. Agents have improved remarkably on coding, math, and some professional tasks, but those benchmarks cover a narrow slice of human work. Most of the lecture is about **how to build tasks, environments, and evaluations for human work**, and why each component is much harder than it looks once the task is open-ended. The last part steps beyond correctness to collaboration, efficiency, safety, human values, and the future of work.

The organizing frame is that evaluating or training agents for human work has three components:

1. **Tasks**: the natural-language request issued by the user.
2. **Environment**: the computer, terminal, browser, or software the agent acts in.
3. **Evaluation**: how the delivered artifact is checked against requirements.

## Timeline

| Time | Topic |
| --- | --- |
| 0:00 | Adoption studies, automation-speed charts, and the need for a reality check |
| 3:37 | Remote Labor Index at about 20%, and benchmarks versus the distribution of human work |
| 7:42 | Re-reading the automation chart: 50% success thresholds and human-time proxies |
| 10:55 | O*NET occupations and the GDPval benchmark |
| 18:14 | Construct validity: templates, task sources, statistical power, coverage |
| 21:12 | Building environments: open-source clones, Gym Anything, sandboxes, data |
| 31:31 | Verifiable versus fuzzy tasks: SWE-bench, Lean, and rubric-based LLM judges |
| 40:06 | Self-bias, randomness, visual bias, and rubric quality in LLM judges |
| 53:46 | Beyond correctness: collaboration, efficiency, safety, and human values |
| 1:02:51 | Future of work: augmentation, shifting skills, and learning as the goal |

## A reality check on agents and human work

### Figures that suggest rapid automation

The opening cites several studies:

- An internal Anthropic study analyzed how its own workers use Claude Code; tasks cluster heavily in software engineering work such as debugging and understanding a codebase.
- A tracking study (referred to as "Meter", likely METR) looked at the past six years and measured the complexity of tasks agents complete autonomously. The timeframe of autonomous tasks almost doubles every several months. In 2020 agents handled simple question answering; they now handle machine-learning tasks such as training a classifier and tasks that take humans tens of hours.
- News stories report companies recording employees' computer activity to train agents, and public anxiety about jobs.

Benchmark scores reinforce the impression: on SWE-bench Verified, a representative software-engineering benchmark, models went from near zero to almost perfect scores in one or two years. Scores also climb quickly on GDPval and OSWorld, and demos show circuit design and interior design.

### What the impressive numbers leave out

The speaker calls these "one side" of capability, then turns to the other side:

- **Remote Labor Index**: tasks collected from the remote digital labor market. The best agents reach only around 20% success; the benchmark is far from solved.
- **Coverage mismatch**: a study compared agent development effort (number of benchmark examples) against the distribution of human work (employment and output). The two are sharply misaligned: agents concentrate on engineering-focused work, while large areas of human work are overlooked. The speaker's provocative summary is that high scores describe roughly 5% of human work.
- **Outputs must be consumed by humans**: agents are not meant to run in isolation; their artifacts must be used and verified by people. On a plot comparing code patches from agents with human "gold" patches, agent solutions are much more verbose on average, making them hard to read and verify.
- **Autonomous score versus collaboration**: another study measured how well agents collaborate with human workers; the ranking is very different from the autonomous success ranking. Optimizing only autonomous benchmarks may not produce good collaborators.
- **User complaints**: surveys list problems such as agents that cannot customize workflows or do not learn from the user's feedback.

### Re-interpreting the charts

Two specific readings of the automation-speed figure matter:

1. A task counts as completed when the agent reaches a **50% success rate**. For real-world high-stakes work, 50% is far too low; many tasks require success rates above 90%. The threshold makes the headline look more advanced than the practical picture.
2. "Autonomy" is measured by the **time a human would take** to do the task. That proxy can mislead: counting words in a passage may take an agent a few minutes while a word-count tool in a document editor does it in seconds. Alternative measures such as cognitive load or procedural complexity are open questions themselves.

On the other side of the news, some organizations rehire humans after trying AI because the output did not meet practical needs. The lecture's plan follows: technical progress on tasks, environments, and evaluation; then dimensions beyond capability; then the future of work.

> **Pitfall**: Benchmark progress covers a narrow, engineering-heavy slice of human work; headline charts depend on thresholds (50% success) and proxies (human completion time) that need interpretation.

## Tasks: mapping human work

### O*NET and GDPval

**O*NET** is a database of US occupations. It covers roughly a thousand occupations, each with tasks workers typically do and related requirements. It is the foundation for much of the work that follows.

**GDPval** had professionals in sectors such as finance and law annotate realistic tasks and evaluation criteria. It contains **220 tasks covering 44 occupations** from O*NET — broad coverage of sectors, but still a tiny subset of all occupations, and each example takes hours of expert annotation effort to create.

### Remote Labor Index and JobBench

Different benchmarks target different task sources:

- **Remote Labor Index** covers online freelance work. Unlike O*NET's surveys of workers in the US labor market, it starts from Upwork: hundreds of freelancers wrote down task instructions, the files needed to complete the task, and their own deliverables as reference for evaluation. It has over 200 projects spanning many work categories.
- **JobBench** starts from a different desire: not automating everything humans do, but automating tasks people **want** automated. Experts annotate tasks based on an existing study of which tasks people would prefer to delegate to agents, in deliberate contrast to GDPval's "automate whatever people are doing".

A student asks whether experts write out their reasoning when annotating tasks. The speaker doubts there is much hidden reasoning in describing a daily task, but agrees that for cognitively demanding tasks, recording intent could matter.

### Scalable task collection from human activity

Manual annotation does not scale, so alternatives collect tasks automatically:

- **Record human computer use**: tools capture screenshots alongside mouse clicks and keystrokes, turning human behavior into action-and-observation trajectories in the same format as agent trajectories. The raw stream is noisy; post-processing must identify meaningful actions, and workers may need to annotate their intent ("why did I click this?") because much context is not visible on screen. This is very scalable and has collected traces across different operating systems, but raises privacy concerns — the speaker points to the news about Meta recording employees' computer activity.
- **Agent-proposed tasks**: in a working environment such as a website, an agent proposes actions and the result is annotated as a task. This is not recommended for benchmarking; it can help train basic capabilities, but synthesized tasks tend to be uninteresting and simple because they are bounded by current agent capability, which remains below human capability.

### Construct validity and benchmark design

A key concept is **construct validity**: the degree to which a benchmark score provides evidence for claims about the target phenomenon. If a benchmark claims to measure "finance report writing", do its tasks and scores actually support conclusions about that ability?

Common pitfalls:

- **Convenience sampling through templates**: create one template ("search for product name on this site") and swap values. This limits diversity and complexity.
- **Narrow task sources**: a thousand tasks on one website may be largely redundant.
- **Statistical power**: agent benchmarks often have hundreds of examples, whereas earlier machine-learning benchmarks had thousands or ten times more. How many examples are needed to claim one agent is significantly better than another? The speaker argues for power analysis.
- **Misalignment with human work**: as shown earlier, benchmark coverage does not match the distribution of human work.

## Environments: where the work happens

The environment is the computer, terminal, sandbox, or software the agent uses; for human work it is usually a coding environment, a desktop computer, or a web browser.

### Software

Three ways to provide the software:

1. **Manually deploy open-source equivalents** when full control and reproducibility matter. Slack is not open source, so The Agent Company project used Rocket.Chat as an open implementation; for GitHub-like tasks one can self-host GitLab. This takes substantial engineering effort.
2. **Download the real software as-is**, which is much easier and adequate if you only need existing features.
3. **Automatically create environments**: **Gym Anything** selects software using O*NET, which records which occupations use which tools, and lets coding agents download and configure the software. Proprietary or paid software is filtered out, but much freely available software remains.

Whatever the software, run it in a **sandbox**: an agent acting without permission could delete files or damage the environment, and reverting is hard without isolation.

### Data inside the environment

It is not enough to install Slack; you also choose what files and channels exist in that workspace. Two approaches:

- **Real data**: for the WebArena benchmark, the team scraped Amazon product information and loaded it into a locally hosted clone. Manual and laborious.
- **LLM-synthesized data**: Gym Anything starts from human-written seed tasks reflecting how people use the software and has a model generate more tasks consistent with that environment. Any LLM-generated process needs careful filtering and validation to ensure realism and usefulness.

Desired properties of environment data:

- **Realistic**: financial reports and spreadsheets complex and formatted the way analysts actually work.
- **Diverse**: cover different tasks and areas within the environment.
- **Difficult**: for example, loading extra distractor repositories so the agent must identify which repository actually matters.

Some environments need no standalone application: **Terminal-Bench** focuses on CLI tasks on files in a terminal, though some tasks still need library installations.

### The sim-to-real gap

Two persistent difficulties remain, at least in open academic research:

- **Proprietary software**: open equivalents are not the same product. Google Docs has a polished interface; the deployable open substitute LibreOffice looks and behaves very differently. An agent that does well on LibreOffice may not do well on Google Docs — a sim-to-real gap for digital agents.
- **Limited access to realistic data**: The Agent Company tables are plain database-style tables, while real finance spreadsheets have elaborate formatting, colors, formulas, and carefully designed figures. Companies keep such data private.

> **Key takeaway**: Environments face a digital sim-to-real gap: open-source substitutes and synthetic or public data differ from proprietary tools and messy real spreadsheets.

## Evaluation: verifiable and fuzzy tasks

### Two ends of a spectrum

Human work ranges from **verifiable** to **fuzzy**:

- Verifiable tasks (math, coding) allow a program to check the solution: run tests, or check a proof. SWE-bench gives an issue and tests that a code patch must pass; formal math can be checked symbolically by a tool such as Lean. Clear success/failure signals make hill-climbing easy, which helps explain fast progress.
- Fuzzy tasks (interior design, logo design) are open-ended; people disagree on what makes a good artifact. The speaker thinks "non-verifiable" is not quite accurate, since quality is not random, but evaluation is much harder. Much human work lies on this side.

### From keyword checks to rubric-based LLM judges

Early programmatic evaluators for fuzzy tasks worked only because agents were weak. For a slide-deck task, the checker extracted slide text and looked for keywords: it couldn't judge visual appeal or whether the deck conveyed the company's values. Those require language-model-based judgment of semantics and appearance.

Simple "give this solution a score" prompting was unstable. The field converged on **LLM-as-a-judge with a rubric**:

- For each task, a rubric lists items (often expert-annotated, or generated).
- Give the model the solution and the rubric and ask for a **binary** success/failure decision on each item.
- Aggregate the items into an overall score. This is more stable, fairer, and more controllable.

GDPval uses experienced experts to write rubrics; the published list is at least three to four times longer than the excerpt shown.

### Ways to create and evolve rubrics

Because rubrics are needed for every task, people are looking for cheaper ways to create them:

1. **LLM-generated rubrics** from the task instruction plus requirements. It works to a degree but needs careful prompting (for example asking for multiple aspects) and strong human validation to ensure the rubric captures what people actually care about.
2. **Evolving rubrics**: start with a rubric generated from the query; run multiple rollouts of the agent to produce several candidate solutions; grade them; analyze where solutions fail or differ; refine the rubric into a more comprehensive, challenging version; then use it for the next round of improvement.
3. **Feedback from experts or humans**: people or agents provide feedback, suggestions, or corrections by typing messages or editing the agent's files; a verifier module converts these raw signals into new or revised criteria in the rubric, making it more comprehensive over iterations.

### Why LLM judges and rubrics still fail

Remaining challenges:

- **Self-bias**: if the same model generates and evaluates a solution, it tends to score its own outputs higher, even with a rubric. The cited study plots score ratios; values above 1 indicate bias, and bias appears across models and rubric formats.
- **Randomness**: the same solution and rubric can yield very different judgments.
- **Poor visual judgment**: a colleague in HCI/UI design reported that agents asked to compare poster or UI designs preferred whichever image was on the left, even when positions were swapped. Other studies likewise find models weak at generating or judging visual artifacts.
- **Rubric quality**: a good rubric may need to differ by model, because different models make different mistakes; and common rubric-generation methods are imperfect.

A study compared three rubric sources — LLM-generated, human-written, and evolving rubrics — by grading an intentionally imperfect solution. Good rubrics should spread scores across the vertical axis because the solution is known to be flawed. LLM-generated rubrics saturated near the top: their criteria did not distinguish good from bad solutions. For academic writing, experienced PhD annotators produced more spread-out scores than LLMs, but for data-visualization tasks the less-trained, less-motivated general workers did not. The conclusion is not that humans cannot write good rubrics, but that they need training and motivation; labs therefore hire experienced professionals and pay them well.

- **No single correct solution**: reports, visualizations, or slides can all be done well in different ways; annotators emphasize different and sometimes conflicting criteria. There is no settled answer for how to write rubrics for such work.

### Dynamic benchmarks and contamination

Benchmarks are expensive and not static. SWE-bench scores rose sharply within a year as many labs worked on it, and the benchmark came to be considered saturated; new and harder benchmarks are needed to capture current failures.

Static test sets also cause **contamination**: models can be trained on the test data. Some SWE-bench scores improve simply by training on the GitHub repositories used in the benchmark. **LiveCodeBench** offers an early, inspiring approach: each month it scrapes newly released LeetCode problems, which are unseen at training time, and evaluates on those for a more realistic, less contaminated score.

Asked how to keep a live benchmark from saturating or leaking, the speaker says the key is making **benchmark creation scalable and automatic**: either hire many people continuously, or automate the collection pipeline. SWE-bench construction from GitHub issues is partly automatable, though the rise of AI-written commits raises the question of whether those belong in a benchmark. Crucially, "automatic" does not mean agents inventing benchmarks: sources still come from humans (recorded behavior, O*NET-based software rankings), while the collection process itself is automated.

> **Architecture comparison: verifiable versus fuzzy tasks**
>
> | Dimension | Verifiable tasks | Fuzzy tasks |
> | --- | --- | --- |
> | Criterion | Deterministic checks such as unit tests or formal proofs | Rubrics and LLM judges |
> | Strength | Clear signal, automatable | Covers open-ended real work |
> | Risk | Narrow and easy to optimize against | Self-preference, randomness and position bias in judges |
> | Requirement | Reproducible tasks and environments | High-quality rubrics and human calibration |

## Beyond task correctness

Correctness is only one dimension of what matters in practice.

### Collaboration and control

People want different interaction patterns: some delegate with minimal communication, others chat constantly. In an earlier web-navigation project, users could take actions directly, pause the agent if they disliked its approach, take over, or hand control back. A study recorded dozens of users across web-navigation tasks and sites: behaviors clustered into patterns — some users distrusted the agent and took over to finish; others patiently guided it with feedback. Signals such as intervention rate and frequency can train an agent to pause when it predicts the user is about to step in.

### Efficiency

Two capable agents may differ radically in cost: one finishes in five hours, another in a hundred. The speaker notes that OpenAI's math-solving effort runs over 10,000 concurrent agents, many working tens of hours, with likely redundancy across similar explorations. In research applications, an agent asked to run experiments for a follow-up to the speaker's "Agent Workflow Memory" paper took hundreds of hours, far more than the experiments should require. Long uninterrupted operation does not mean every hour contributes to the final result.

### Privacy, safety, and security

A popular agent framework this year impressed people with its capability, but much of that capability came from users granting broad permissions to access information or send messages. There were cases of agents deleting files without permission; people over-trust agents and grant permissions they should not. The speaker notes many safety benchmarks now exist — several times more than two years ago — yet they still seem poor at predicting real-world incidents. Static benchmarks may not fit agent safety because behavior is environment-dependent; empirical rollouts of agents are one proposed direction.

### Human values and joy at work

Work is not only productivity; some tasks carry value for the people doing them. One study plots how much joy a task brings (vertical axis) against how exposed it is to AI automation (horizontal axis). Automation concentrates on tasks people find joyful, while mundane, redundant work is less automated. This connects back to JobBench's question: automate whatever humans do, or automate what humans want automated?

> **Key takeaway**: Beyond correctness, agents must fit human interaction styles, use time efficiently, respect permissions and privacy, and avoid automating away the parts of work people value. The future likely involves augmentation, shifting skill value, and continuous adaptation rather than a fixed set of jobs disappearing.

## The future of human work

With an explicit disclaimer that she is not an economist, the speaker offers several interpretations:

- A 2022/2023 paper estimated that around **80% of the US workforce** has at least some tasks affected by AI automation, which commentary often turns into "AI takes jobs".
- The "automation replaces jobs" claim implicitly assumes humans already do all work perfectly and nothing can improve. Many workers feel specific tasks could be improved or accelerated; those are places for agents to **augment** work.
- A survey of workers across more than a hundred occupations asked which tasks they **want** AI to automate, and asked AI experts to rate how capable and likely automation is in each area. The top-left corner — high human desire, lower current capability — reveals many augmentation opportunities.
- Human work is **not a fixed finite set** of tasks. It evolves continuously, even without AI; new tasks and jobs emerge, such as forward-deployed engineers. That is no guarantee of smooth transition, hence "with a grain of salt".
- When AI can do a task, humans need not stop doing it, but the **value of acquiring that skill** drops. A panel of economists and an MIT professor's advice: people must stay **adaptive** rather than train for one major and one job for fifty years.
- In software engineering, a Princeton professor's talk (Arvind) charts how task value shifts with AI: implementation and delivery can be automated, while deciding what to build, why a module exists, why it is designed that way, how to verify correctness, and what test cases to write become more important. The course's open AI-use policy for quizzes reflects this: use AI for execution, but still learn to decide what to work on, the motivation behind a design, and verification.
- Human **motivation and judgment** become more important. This is especially challenging for early-career workers and junior students; the speaker cites a Stanford study on AI's employment effects without detailing its findings.
- Human work is not only output; it includes **training and personal growth**. A doctor's example: junior doctors write patient records, not because the task is easy to automate, but because doing it teaches them which questions to ask patients. Likewise, writing progress documents or making slides in a course is not mainly about the artifact; the process trains planning, motivation, and logical thinking.
- How human work develops depends on how we educate people in universities and continue learning at work. The closing advice: we can choose how to use AI agents and how they affect our work; **don't stop learning**, and use AI to improve yourself.

## Takeaways

- Building tasks for human work means choosing a labor-market source (O*NET, freelance platforms, wanted-automation surveys, recorded computer use) and worrying about construct validity, diversity, statistical power, and contamination.
- Verifiable tasks are easy to hill-climb on; fuzzy tasks need rubrics and LLM judges, which suffer from self-bias, randomness, visual-position bias, and rubric saturation. Good rubrics come from trained, motivated experts or from iterative evolution with feedback.

## Check your understanding

**1. Why does the speaker say high benchmark scores describe only about 5% of human work?**

> **Reference answer**: When you compare where agent benchmarks are built (measured by number of benchmark examples) with the distribution of human work by employment and output, they are sharply misaligned. Benchmarks cluster on engineering-focused work, while most other occupations and task types are barely represented. So high scores on coding, math, or professional benchmarks show capability on a small, unrepresentative slice, not on human work in general. The Remote Labor Index, built from real freelance tasks, had best-agent success around 20%, illustrating the gap.

**2. What two measurement issues weaken the "automation doubles every few months" chart?**

> **Reference answer**: First, a task is credited when the agent reaches a 50% success rate, which is far below what high-stakes real work requires (often above 90%). Second, task difficulty or autonomy is estimated by human completion time, but humans are sometimes slower than simple tools — counting words in a document is done in seconds by a built-in tool while an agent may take minutes. Thus the chart may overstate practical readiness. Alternatives such as cognitive load or procedural complexity are not yet settled either.

**3. What is construct validity, and give two ways a benchmark can fail it.**

> **Reference answer**: Construct validity is the degree to which a benchmark score provides evidence for claims about the target phenomenon — for example, whether a "finance report writing" benchmark's tasks and scores really support conclusions about that ability. Ways to fail it: using convenience templates (one template with swapped product names) so tasks lack diversity and complexity; sourcing too many tasks from one website or environment so they are redundant; using too few examples without statistical power to distinguish agents; and covering a slice of work misaligned with real occupational distribution. (Any two suffices with explanation.)

**4. Why do rubric-based LLM judges help on fuzzy tasks, and what are their main failure modes?**

> **Reference answer**: They help because open-ended artifacts (slides, reports, designs) have no single correct answer or test, and asking for a single score is unstable and hard to interpret. A rubric breaks evaluation into items; the model gives a binary pass/fail per item and the results are aggregated, which is more stable, fair, and controllable. Failure modes: self-bias (models score their own outputs higher, even with rubrics), randomness across repeated judgments, poor visual judgment and position bias (preferring the left image), and low-quality rubrics — LLM-generated rubrics often saturate near the top and fail to separate good from bad solutions; human rubrics are better only when annotators are trained and motivated.

**5. Why is "automatic benchmark creation" not the same as "letting agents invent benchmarks", and what problem does a live benchmark solve?**

> **Reference answer**: Live benchmarks like LiveCodeBench address contamination and saturation by continually adding newly released problems that models have not seen; creating them requires a scalable, automatic pipeline. But the ground truth should still come from humans — recorded human computer-use behavior, real GitHub issues, O*NET-ranked software — with automation running the collection and processing, because agent-synthesized tasks are bounded by current agent capability and tend to be simple or uninteresting. Using agents to invent tasks or environments without a human information source adds little reliable signal.

## Connections

This lecture complements the earlier evaluation and safety material by moving from benchmark numbers to the construction of benchmarks for human work. The verification discussion connects back to the coding-agent lectures (tests as verifiable rewards) and forward to the course's emphasis on harness and real-world deployment. Its final theme — that human judgment, motivation, and learning remain central — also echoes the OpenHands lessons: agent products succeed when they fit human workflows, not when they merely maximize autonomous task scores.
