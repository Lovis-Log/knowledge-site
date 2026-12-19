---
slug: "17-ai-agents-for-human-work"
title: "AI Agents for Human Work: Tasks, Environments, Evaluation, and the Future of Work"
summary: "A reality check on agent capability against the actual distribution of human work: how benchmarks are built from O*NET, freelance markets and computer-use traces, how environments and rubrics are constructed, why evaluation of fuzzy work remains hard, and what lies beyond correctness for the future of work."
updatedAt: "2026-12-19"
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

The opening cites several studies ([0:00](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=0s)):

- An internal Anthropic study analyzed how its own workers use Claude Code; tasks cluster heavily in software engineering work such as debugging and understanding a codebase ([0:29](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=29s)).
- A tracking study (referred to as "Meter", likely METR) looked at the past six years and measured the complexity of tasks agents complete autonomously ([0:53](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=53s)). The timeframe of autonomous tasks almost doubles every several months. In 2020 agents handled simple question answering; they now handle machine-learning tasks such as training a classifier and tasks that take humans tens of hours.
- News stories report companies recording employees' computer activity to train agents, and public anxiety about jobs.

Benchmark scores reinforce the impression ([2:30](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=150s)): on SWE-bench Verified, a representative software-engineering benchmark, models went from near zero to almost perfect scores in one or two years. Scores also climb quickly on GDPval and OSWorld, and demos show circuit design and interior design ([3:07](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=187s)).

### What the impressive numbers leave out

The speaker calls these "one side" of capability, then turns to the other side ([3:23](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=203s)):

- **Remote Labor Index**: tasks collected from the remote digital labor market. The best agents reach only around 20% success; the benchmark is far from solved ([3:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=217s)).
- **Coverage mismatch**: a study compared agent development effort (number of benchmark examples) against the distribution of human work (employment and output). The two are sharply misaligned: agents concentrate on engineering-focused work, while large areas of human work are overlooked. The speaker's provocative summary is that high scores describe roughly 5% of human work ([4:13](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=253s)).
- **Outputs must be consumed by humans**: agents are not meant to run in isolation; their artifacts must be used and verified by people ([4:55](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=295s)). On a plot comparing code patches from agents with human "gold" patches, agent solutions are much more verbose on average, making them hard to read and verify ([5:07](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=307s)).
- **Autonomous score versus collaboration**: another study measured how well agents collaborate with human workers; the ranking is very different from the autonomous success ranking. Optimizing only autonomous benchmarks may not produce good collaborators ([5:57](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=357s)).
- **User complaints**: surveys list problems such as agents that cannot customize workflows or do not learn from the user's feedback ([6:33](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=393s)).

### Re-interpreting the charts

Two specific readings of the automation-speed figure matter ([7:34](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=454s)):

1. A task counts as completed when the agent reaches a **50% success rate** ([7:42](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=462s)). For real-world high-stakes work, 50% is far too low; many tasks require success rates above 90%. The threshold makes the headline look more advanced than the practical picture.
2. "Autonomy" is measured by the **time a human would take** to do the task. That proxy can mislead: counting words in a passage may take an agent a few minutes while a word-count tool in a document editor does it in seconds ([8:24](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=504s)). Alternative measures such as cognitive load or procedural complexity are open questions themselves ([8:40](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=520s)).

On the other side of the news, some organizations rehire humans after trying AI because the output did not meet practical needs ([9:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=542s)). The lecture's plan follows: technical progress on tasks, environments, and evaluation; then dimensions beyond capability; then the future of work.

## Tasks: mapping human work

### O*NET and GDPval

**O*NET** is a database of US occupations ([10:55](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=655s)). It covers roughly a thousand occupations, each with tasks workers typically do and related requirements. It is the foundation for much of the work that follows.

**GDPval** had professionals in sectors such as finance and law annotate realistic tasks and evaluation criteria ([11:28](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=688s)). It contains **220 tasks covering 44 occupations** from O*NET — broad coverage of sectors, but still a tiny subset of all occupations, and each example takes hours of expert annotation effort to create ([12:10](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=730s)).

### Remote Labor Index and JobBench

Different benchmarks target different task sources:

- **Remote Labor Index** covers online freelance work ([12:48](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=768s)). Unlike O*NET's surveys of workers in the US labor market, it starts from Upwork: hundreds of freelancers wrote down task instructions, the files needed to complete the task, and their own deliverables as reference for evaluation. It has over 200 projects spanning many work categories ([13:27](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=807s)).
- **JobBench** starts from a different desire: not automating everything humans do, but automating tasks people **want** automated ([14:17](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=857s)). Experts annotate tasks based on an existing study of which tasks people would prefer to delegate to agents, in deliberate contrast to GDPval's "automate whatever people are doing".

A student asks whether experts write out their reasoning when annotating tasks ([15:00](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=900s)). The speaker doubts there is much hidden reasoning in describing a daily task, but agrees that for cognitively demanding tasks, recording intent could matter ([15:18](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=918s)).

### Scalable task collection from human activity

Manual annotation does not scale, so alternatives collect tasks automatically ([15:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=958s)):

- **Record human computer use**: tools capture screenshots alongside mouse clicks and keystrokes, turning human behavior into action-and-observation trajectories in the same format as agent trajectories ([16:10](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=970s)). The raw stream is noisy; post-processing must identify meaningful actions, and workers may need to annotate their intent ("why did I click this?") because much context is not visible on screen ([16:27](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=987s)). This is very scalable and has collected traces across different operating systems ([17:05](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1025s)), but raises privacy concerns — the speaker points to the news about Meta recording employees' computer activity ([16:41](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1001s)).
- **Agent-proposed tasks**: in a working environment such as a website, an agent proposes actions and the result is annotated as a task ([17:33](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1053s)). This is not recommended for benchmarking; it can help train basic capabilities, but synthesized tasks tend to be uninteresting and simple because they are bounded by current agent capability, which remains below human capability ([17:48](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1068s)).

### Construct validity and benchmark design

A key concept is **construct validity** ([18:14](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1094s)): the degree to which a benchmark score provides evidence for claims about the target phenomenon. If a benchmark claims to measure "finance report writing", do its tasks and scores actually support conclusions about that ability? ([18:42](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1122s))

Common pitfalls ([19:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1142s)):

- **Convenience sampling through templates**: create one template ("search for product name on this site") and swap values. This limits diversity and complexity ([19:35](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1175s)).
- **Narrow task sources**: a thousand tasks on one website may be largely redundant ([19:49](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1189s)).
- **Statistical power**: agent benchmarks often have hundreds of examples, whereas earlier machine-learning benchmarks had thousands or ten times more. How many examples are needed to claim one agent is significantly better than another? The speaker argues for power analysis ([20:07](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1207s)).
- **Misalignment with human work**: as shown earlier, benchmark coverage does not match the distribution of human work ([20:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1246s)).

## Environments: where the work happens

The environment is the computer, terminal, sandbox, or software the agent uses; for human work it is usually a coding environment, a desktop computer, or a web browser ([21:12](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1272s)).

### Software

Three ways to provide the software ([21:45](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1305s)):

1. **Manually deploy open-source equivalents** when full control and reproducibility matter ([21:59](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1319s)). Slack is not open source, so The Agent Company project used Rocket.Chat as an open implementation; for GitHub-like tasks one can self-host GitLab. This takes substantial engineering effort ([22:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1341s), [22:50](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1370s)).
2. **Download the real software as-is**, which is much easier and adequate if you only need existing features ([23:16](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1396s)).
3. **Automatically create environments**: **Gym Anything** selects software using O*NET, which records which occupations use which tools, and lets coding agents download and configure the software ([23:39](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1419s)). Proprietary or paid software is filtered out, but much freely available software remains ([24:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1444s)).

Whatever the software, run it in a **sandbox**: an agent acting without permission could delete files or damage the environment, and reverting is hard without isolation ([24:39](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1479s)).

### Data inside the environment

It is not enough to install Slack; you also choose what files and channels exist in that workspace ([25:03](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1503s)). Two approaches ([25:29](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1529s)):

- **Real data**: for the WebArena benchmark, the team scraped Amazon product information and loaded it into a locally hosted clone. Manual and laborious.
- **LLM-synthesized data**: Gym Anything starts from human-written seed tasks reflecting how people use the software and has a model generate more tasks consistent with that environment ([25:53](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1553s)). Any LLM-generated process needs careful filtering and validation to ensure realism and usefulness ([26:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1581s)).

Desired properties of environment data ([26:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1597s)):

- **Realistic**: financial reports and spreadsheets complex and formatted the way analysts actually work.
- **Diverse**: cover different tasks and areas within the environment.
- **Difficult**: for example, loading extra distractor repositories so the agent must identify which repository actually matters ([27:09](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1629s), [27:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1656s)).

Some environments need no standalone application: **Terminal-Bench** focuses on CLI tasks on files in a terminal, though some tasks still need library installations ([28:03](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1683s)).

### The sim-to-real gap

Two persistent difficulties remain, at least in open academic research ([28:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1731s)):

- **Proprietary software**: open equivalents are not the same product. Google Docs has a polished interface; the deployable open substitute LibreOffice looks and behaves very differently ([29:07](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1747s)). An agent that does well on LibreOffice may not do well on Google Docs — a sim-to-real gap for digital agents ([29:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1776s)).
- **Limited access to realistic data**: The Agent Company tables are plain database-style tables, while real finance spreadsheets have elaborate formatting, colors, formulas, and carefully designed figures ([30:10](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1810s), [30:35](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1835s)). Companies keep such data private ([30:50](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1850s)).

## Evaluation: verifiable and fuzzy tasks

### Two ends of a spectrum

Human work ranges from **verifiable** to **fuzzy** ([31:31](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1891s)):

- Verifiable tasks (math, coding) allow a program to check the solution: run tests, or check a proof. SWE-bench gives an issue and tests that a code patch must pass ([32:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1971s)); formal math can be checked symbolically by a tool such as Lean ([33:12](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1992s)). Clear success/failure signals make hill-climbing easy, which helps explain fast progress ([33:38](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2018s)).
- Fuzzy tasks (interior design, logo design) are open-ended; people disagree on what makes a good artifact. The speaker thinks "non-verifiable" is not quite accurate, since quality is not random, but evaluation is much harder. Much human work lies on this side ([33:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2038s)).

### From keyword checks to rubric-based LLM judges

Early programmatic evaluators for fuzzy tasks worked only because agents were weak ([34:35](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2075s)). For a slide-deck task, the checker extracted slide text and looked for keywords ([34:55](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2095s)): it couldn't judge visual appeal or whether the deck conveyed the company's values ([35:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2106s)). Those require language-model-based judgment of semantics and appearance ([35:39](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2139s)).

Simple "give this solution a score" prompting was unstable. The field converged on **LLM-as-a-judge with a rubric** ([35:56](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2156s)):

- For each task, a rubric lists items (often expert-annotated, or generated).
- Give the model the solution and the rubric and ask for a **binary** success/failure decision on each item.
- Aggregate the items into an overall score. This is more stable, fairer, and more controllable ([36:20](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2180s)).

GDPval uses experienced experts to write rubrics; the published list is at least three to four times longer than the excerpt shown ([36:49](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2209s), [37:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2231s)).

### Ways to create and evolve rubrics

Because rubrics are needed for every task, people are looking for cheaper ways to create them ([37:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2231s)):

1. **LLM-generated rubrics** from the task instruction plus requirements ([37:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2257s)). It works to a degree but needs careful prompting (for example asking for multiple aspects) and strong human validation to ensure the rubric captures what people actually care about ([37:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2278s)).
2. **Evolving rubrics**: start with a rubric generated from the query; run multiple rollouts of the agent to produce several candidate solutions; grade them; analyze where solutions fail or differ; refine the rubric into a more comprehensive, challenging version; then use it for the next round of improvement ([38:22](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2302s)).
3. **Feedback from experts or humans**: people or agents provide feedback, suggestions, or corrections by typing messages or editing the agent's files; a verifier module converts these raw signals into new or revised criteria in the rubric, making it more comprehensive over iterations ([38:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2338s), [39:18](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2358s)).

### Why LLM judges and rubrics still fail

Remaining challenges ([39:54](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2394s)):

- **Self-bias**: if the same model generates and evaluates a solution, it tends to score its own outputs higher, even with a rubric ([40:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2406s)). The cited study plots score ratios; values above 1 indicate bias, and bias appears across models and rubric formats ([40:32](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2432s)).
- **Randomness**: the same solution and rubric can yield very different judgments ([41:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2462s)).
- **Poor visual judgment**: a colleague in HCI/UI design reported that agents asked to compare poster or UI designs preferred whichever image was on the left, even when positions were swapped ([41:18](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2478s)). Other studies likewise find models weak at generating or judging visual artifacts ([41:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2506s)).
- **Rubric quality**: a good rubric may need to differ by model, because different models make different mistakes; and common rubric-generation methods are imperfect ([42:15](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2535s)).

A study compared three rubric sources — LLM-generated, human-written, and evolving rubrics — by grading an intentionally imperfect solution ([42:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2566s)). Good rubrics should spread scores across the vertical axis because the solution is known to be flawed. LLM-generated rubrics saturated near the top: their criteria did not distinguish good from bad solutions ([43:29](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2609s)). For academic writing, experienced PhD annotators produced more spread-out scores than LLMs, but for data-visualization tasks the less-trained, less-motivated general workers did not ([43:49](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2629s), [44:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2646s)). The conclusion is not that humans cannot write good rubrics, but that they need training and motivation; labs therefore hire experienced professionals and pay them well ([44:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2676s), [45:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2711s)).

- **No single correct solution**: reports, visualizations, or slides can all be done well in different ways; annotators emphasize different and sometimes conflicting criteria ([45:38](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2738s), [46:10](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2770s)). There is no settled answer for how to write rubrics for such work.

### Dynamic benchmarks and contamination

Benchmarks are expensive and not static ([46:24](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2784s)). SWE-bench scores rose sharply within a year as many labs worked on it, and the benchmark came to be considered saturated; new and harder benchmarks are needed to capture current failures ([46:44](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2804s)).

Static test sets also cause **contamination**: models can be trained on the test data. Some SWE-bench scores improve simply by training on the GitHub repositories used in the benchmark ([47:09](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2829s), [47:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2857s)). **LiveCodeBench** offers an early, inspiring approach: each month it scrapes newly released LeetCode problems, which are unseen at training time, and evaluates on those for a more realistic, less contaminated score ([48:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2884s), [48:25](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2905s)).

Asked how to keep a live benchmark from saturating or leaking ([49:26](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2966s)), the speaker says the key is making **benchmark creation scalable and automatic** ([49:59](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2999s)): either hire many people continuously, or automate the collection pipeline. SWE-bench construction from GitHub issues is partly automatable ([50:27](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3027s)), though the rise of AI-written commits raises the question of whether those belong in a benchmark ([50:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3058s)). Crucially, "automatic" does not mean agents inventing benchmarks ([51:29](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3089s)): sources still come from humans (recorded behavior, O*NET-based software rankings), while the collection process itself is automated ([52:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3131s), [52:57](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3177s)).

## Beyond task correctness

Correctness is only one dimension of what matters in practice ([53:26](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3206s)).

### Collaboration and control

People want different interaction patterns: some delegate with minimal communication, others chat constantly ([53:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3226s)). In an earlier web-navigation project, users could take actions directly, pause the agent if they disliked its approach, take over, or hand control back ([54:13](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3253s)). A study recorded dozens of users across web-navigation tasks and sites ([55:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3311s)): behaviors clustered into patterns — some users distrusted the agent and took over to finish; others patiently guided it with feedback ([55:26](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3326s)). Signals such as intervention rate and frequency can train an agent to pause when it predicts the user is about to step in ([56:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3364s)).

### Efficiency

Two capable agents may differ radically in cost: one finishes in five hours, another in a hundred ([56:31](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3391s), [56:43](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3403s)). The speaker notes that OpenAI's math-solving effort runs over 10,000 concurrent agents, many working tens of hours, with likely redundancy across similar explorations ([57:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3422s)). In research applications, an agent asked to run experiments for a follow-up to the speaker's "Agent Workflow Memory" paper took hundreds of hours, far more than the experiments should require ([57:25](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3445s)). Long uninterrupted operation does not mean every hour contributes to the final result ([58:15](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3495s)).

### Privacy, safety, and security

A popular agent framework this year impressed people with its capability, but much of that capability came from users granting broad permissions to access information or send messages ([58:47](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3527s)). There were cases of agents deleting files without permission; people over-trust agents and grant permissions they should not ([59:17](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3557s)). The speaker notes many safety benchmarks now exist — several times more than two years ago — yet they still seem poor at predicting real-world incidents ([59:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3586s), [1:00:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3604s)). Static benchmarks may not fit agent safety because behavior is environment-dependent; empirical rollouts of agents are one proposed direction ([1:00:34](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3634s)).

### Human values and joy at work

Work is not only productivity; some tasks carry value for the people doing them ([1:01:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3664s)). One study plots how much joy a task brings (vertical axis) against how exposed it is to AI automation (horizontal axis) ([1:01:34](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3694s)). Automation concentrates on tasks people find joyful, while mundane, redundant work is less automated ([1:02:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3722s)). This connects back to JobBench's question: automate whatever humans do, or automate what humans want automated? ([1:02:13](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3733s))

## The future of human work

With an explicit disclaimer that she is not an economist ([1:02:26](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3746s), [1:02:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3771s)), the speaker offers several interpretations:

- A 2022/2023 paper estimated that around **80% of the US workforce** has at least some tasks affected by AI automation ([1:02:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3771s)), which commentary often turns into "AI takes jobs" ([1:03:24](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3804s)).
- The "automation replaces jobs" claim implicitly assumes humans already do all work perfectly and nothing can improve. Many workers feel specific tasks could be improved or accelerated; those are places for agents to **augment** work ([1:03:42](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3822s), [1:04:05](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3845s)).
- A survey of workers across more than a hundred occupations asked which tasks they **want** AI to automate, and asked AI experts to rate how capable and likely automation is in each area ([1:04:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3861s)). The top-left corner — high human desire, lower current capability — reveals many augmentation opportunities ([1:04:38](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3878s), [1:05:05](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3905s)).
- Human work is **not a fixed finite set** of tasks ([1:05:39](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3939s)). It evolves continuously, even without AI; new tasks and jobs emerge, such as forward-deployed engineers ([1:05:56](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3956s), [1:06:20](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3980s)). That is no guarantee of smooth transition, hence "with a grain of salt".
- When AI can do a task, humans need not stop doing it, but the **value of acquiring that skill** drops ([1:06:30](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3990s), [1:06:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4011s)). A panel of economists and an MIT professor's advice: people must stay **adaptive** rather than train for one major and one job for fifty years ([1:07:16](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4036s)).
- In software engineering, a Princeton professor's talk (Arvind) charts how task value shifts with AI ([1:07:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4057s), [1:08:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4086s)): implementation and delivery can be automated, while deciding what to build, why a module exists, why it is designed that way, how to verify correctness, and what test cases to write become more important ([1:08:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4101s)). The course's open AI-use policy for quizzes reflects this: use AI for execution, but still learn to decide what to work on, the motivation behind a design, and verification ([1:08:42](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4122s), [1:09:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4142s)).
- Human **motivation and judgment** become more important ([1:09:19](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4159s)). This is especially challenging for early-career workers and junior students; the speaker cites a Stanford study on AI's employment effects without detailing its findings ([1:09:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4191s)).
- Human work is not only output; it includes **training and personal growth** ([1:10:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4221s)). A doctor's example: junior doctors write patient records, not because the task is easy to automate, but because doing it teaches them which questions to ask patients ([1:10:40](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4240s), [1:11:09](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4269s)). Likewise, writing progress documents or making slides in a course is not mainly about the artifact; the process trains planning, motivation, and logical thinking ([1:11:09](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4269s), [1:11:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4296s)).
- How human work develops depends on how we educate people in universities and continue learning at work ([1:11:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4296s)). The closing advice: we can choose how to use AI agents and how they affect our work; **don't stop learning**, and use AI to improve yourself ([1:12:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4326s)).

## Takeaways

- Benchmark progress covers a narrow, engineering-heavy slice of human work; headline charts depend on thresholds (50% success) and proxies (human completion time) that need interpretation.
- Building tasks for human work means choosing a labor-market source (O*NET, freelance platforms, wanted-automation surveys, recorded computer use) and worrying about construct validity, diversity, statistical power, and contamination.
- Environments face a digital sim-to-real gap: open-source substitutes and synthetic or public data differ from proprietary tools and messy real spreadsheets.
- Verifiable tasks are easy to hill-climb on; fuzzy tasks need rubrics and LLM judges, which suffer from self-bias, randomness, visual-position bias, and rubric saturation. Good rubrics come from trained, motivated experts or from iterative evolution with feedback.
- Beyond correctness, agents must fit human interaction styles, use time efficiently, respect permissions and privacy, and avoid automating away the parts of work people value. The future likely involves augmentation, shifting skill value, and continuous adaptation rather than a fixed set of jobs disappearing.

## Check your understanding

**1. Why does the speaker say high benchmark scores describe only about 5% of human work?**

Reference answer: When you compare where agent benchmarks are built (measured by number of benchmark examples) with the distribution of human work by employment and output, they are sharply misaligned. Benchmarks cluster on engineering-focused work, while most other occupations and task types are barely represented. So high scores on coding, math, or professional benchmarks show capability on a small, unrepresentative slice, not on human work in general. The Remote Labor Index, built from real freelance tasks, had best-agent success around 20%, illustrating the gap.

**2. What two measurement issues weaken the "automation doubles every few months" chart?**

Reference answer: First, a task is credited when the agent reaches a 50% success rate, which is far below what high-stakes real work requires (often above 90%). Second, task difficulty or autonomy is estimated by human completion time, but humans are sometimes slower than simple tools — counting words in a document is done in seconds by a built-in tool while an agent may take minutes. Thus the chart may overstate practical readiness. Alternatives such as cognitive load or procedural complexity are not yet settled either.

**3. What is construct validity, and give two ways a benchmark can fail it.**

Reference answer: Construct validity is the degree to which a benchmark score provides evidence for claims about the target phenomenon — for example, whether a "finance report writing" benchmark's tasks and scores really support conclusions about that ability. Ways to fail it: using convenience templates (one template with swapped product names) so tasks lack diversity and complexity; sourcing too many tasks from one website or environment so they are redundant; using too few examples without statistical power to distinguish agents; and covering a slice of work misaligned with real occupational distribution. (Any two suffices with explanation.)

**4. Why do rubric-based LLM judges help on fuzzy tasks, and what are their main failure modes?**

Reference answer: They help because open-ended artifacts (slides, reports, designs) have no single correct answer or test, and asking for a single score is unstable and hard to interpret. A rubric breaks evaluation into items; the model gives a binary pass/fail per item and the results are aggregated, which is more stable, fair, and controllable. Failure modes: self-bias (models score their own outputs higher, even with rubrics), randomness across repeated judgments, poor visual judgment and position bias (preferring the left image), and low-quality rubrics — LLM-generated rubrics often saturate near the top and fail to separate good from bad solutions; human rubrics are better only when annotators are trained and motivated.

**5. Why is "automatic benchmark creation" not the same as "letting agents invent benchmarks", and what problem does a live benchmark solve?**

Reference answer: Live benchmarks like LiveCodeBench address contamination and saturation by continually adding newly released problems that models have not seen; creating them requires a scalable, automatic pipeline. But the ground truth should still come from humans — recorded human computer-use behavior, real GitHub issues, O*NET-ranked software — with automation running the collection and processing, because agent-synthesized tasks are bounded by current agent capability and tend to be simple or uninteresting. Using agents to invent tasks or environments without a human information source adds little reliable signal.

## Connections

This lecture complements the earlier evaluation and safety material by moving from benchmark numbers to the construction of benchmarks for human work. The verification discussion connects back to the coding-agent lectures (tests as verifiable rewards) and forward to the course's emphasis on harness and real-world deployment. Its final theme — that human judgment, motivation, and learning remain central — also echoes the OpenHands lessons: agent products succeed when they fit human workflows, not when they merely maximize autonomous task scores.
