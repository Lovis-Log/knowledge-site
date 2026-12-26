---
slug: "19-rethinking-human-ai-collaboration"
title: "Rethinking Human–AI Collaboration in the Agentic Era"
summary: "Guest lecture by Valerie Chen on human–agent collaboration: designing interactions that clarify goals and time proactive help, learning from real interaction traces to compare and improve agent designs, and measuring how delegation affects human understanding and skill."
updatedAt: "2026-12-26"
content_type: "video-course"
tags:
  - "ai-agents"
  - "human-ai-collaboration"
  - "human-agent-interaction"
  - "evaluation"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 19. Rethinking Human-AI Collaboration in the Agentic Era"
    url: "https://www.youtube.com/watch?v=BpIVqnbSwuM"
    author: "Valerie Chen"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 course site"
    url: "https://cmu-agents.com"
---

## Why this lecture matters

This is a guest lecture by **Valerie Chen**, then a postdoc at Stanford, previously a PhD student at CMU's Machine Learning Department working on human–AI interaction from code assistance to agents, and headed to UIUC as an assistant professor. Her goal is to bring the pre-agent literature on human–AI interaction and collaboration back into the conversation: what is still relevant, what may no longer be, and what new challenges agents create. Coding agents are the running example, but the instructor notes that the lessons transfer to other agent workflows.

The talk opens with a scenario. A user wants to open a coffee shop and has some data for deciding how to invest; they ask a data-science agent for help. The agent proposes a sensible high-level plan — read the data, clean it, run exploratory data analysis — and the user says "sounds good, go ahead". A long time later the agent dumps a huge log of work and a pile of code. On inspection, the user finds assumptions the agent should have clarified, and much of the work was for nothing.

A helpful collaborative agent should not simply run the analysis end to end and hand a data scientist a dump to review, only for them to discover it is not useful. It would do better to generate part of the process, run an initial analysis, get the user's feedback to verify assumptions and how the data was collected — checks the user can make easily on a few data points — and then continue. The aim is an agent that supports the user's own analysis process, completes subtasks fully, and scaffolds ways for the user to get involved so their domain knowledge and feedback enter the loop. The same pattern applies to math, science, education, and finance.

Why the pre-agent playbook no longer suffices:

| | Pre-agent era | Agent era |
| --- | --- | --- |
| Workflow | Largely human-driven, with a well-defined moment to call the model | Interleaved actions and handoffs: the user acts, hands off, gives feedback or follow-up prompts, and the agent does more work |
| Invoking the model | The user knows exactly when, e.g., a classification model | Many handoffs, and the agent should behave differently at each one |
| Verification | Easy: check the prediction for one specific case | Check assumptions, intermediate progress, and outcomes; request follow-up work |
| New challenge | — | Articulating goals and constraints; monitoring and interrupting a running agent; checking what it did |

The instructor also places this in a larger picture: model launches are pitched as models standing on their own, yet in practice people use them inside collaborative, application-embedded contexts. A quick show of hands about Codex, Cursor, Claude Code, and ChatGPT illustrates how quickly coding practice changed.

The lecture has three parts:

1. **Designing the interaction** — how to build the right kinds of interactions for agentic contexts.
2. **Learning from interactions** — how to learn from users' interactions with agents.
3. **Downstream effects** — how long-term agent use changes the people who use it.

## Timeline

| Time | Topic |
| --- | --- |
| 0:00 | Guest lecture by Valerie Chen on rethinking human–AI collaboration in the agentic era |
| 2:12 | Coffee-shop data-science scenario: end-to-end delivery versus checking assumptions mid-way |
| 8:30 | Mixed-initiative interaction from 1999 HCI, and the 2019 human–AI interaction guidelines |
| 15:37 | Mapping guidelines to three phases: before handoff, while the agent works, when reviewing |
| 20:52 | A theory-of-mind agent that uses user memory to clarify goals before acting |
| 24:40 | JetBrains Fleet: five-day study of proactive suggestions while coding and during code review |
| 31:55 | Comparing agent designs from real interaction trajectories, deployed on OpenHands |
| 43:56 | Comprehension study: agent users versus chatbot-only users building websites |
| 52:15 | Complex code is harder to build on for agents too, not only for people |
| 54:52 | Forward-deployed-engineer upskilling study: a month with Codex or Claude Code |

## Part 1: Designing the interaction

### Mixed-initiative interaction: the long history behind today's guidelines

The speaker reaches back to the HCI literature of 1999, to **mixed-initiative interaction**: a flexible interaction strategy in which each agent — human or computer — contributes what it is best suited for at the most appropriate time. Eric Horvitz's 1999 paper *Principles of Mixed-Initiative User Interfaces* is the best-known example: it discusses Microsoft Outlook and how to time interactions with a user based on what the system knows about them, such as how they schedule appointments. The lecture notes that this is the pre-LLM ancestor of the personal assistants people are trying to build now. Horvitz's principles range from the early stages of an interaction, where the system needs to understand the user's goals, through the interaction itself.

A 2019 follow-up by Amershi and colleagues took those principles, which had not been grounded in user studies or products, and reorganized them into categories: what to consider initially, during interactions, when the AI is wrong, and over time. Participants across Microsoft gave feedback on the guidelines against the products they worked on — which aspects were relevant, and how clear each statement was — to refine the list for anyone building human–AI interactions. The 2019 work became a seminal reference for HCI researchers, and the speaker later uses both Horvitz's and Amershi's guidelines in her mapping.

She then polls the class on what current agents need to improve most, using options distilled from the 1999 and 2019 guidelines. The results show that the old concerns remain current:

- **76%** chose accounting for uncertainty in user goals;
- **55%** chose better retaining recent interactions;
- others chose reducing the cost of incorrect guesses and supporting interaction to refine results.

The guidelines map onto three phases of the interaction:

| Phase | What the user needs | What the agent or interface should do |
| --- | --- | --- |
| Before handing off to the agent | Uncertainty about the user's goal; understanding the scope; knowing what the system can do and how well | Appropriately scope the task; make the system's capabilities and limits clear |
| While the agent is working | Attention and timing; ability to intervene and terminate; contextually relevant information; efficient invoking and dismissing of the agent | Let users monitor progress, interrupt, hand work back, and return to the agent when needed |
| When reviewing the work | Cost of poor guesses; refining the results; continuing to learn from additional observations; correcting the agent efficiently; understanding why the system did what it did | Support cheap correction, explanation, and follow-up |

The agent era changes the content of these phases even though the categories survive. Before, the system was a predefined service; now users must articulate goals and constraints. During, users used to wait for a prediction; now they monitor progress or interrupt work. After, they used to accept or override a prediction; now they check outcomes and may request follow-up work.

The direction the speaker has been pursuing is to move from **reactive** systems to **proactive** ones. Instead of waiting for a prompt and then responding, an agent can draw on context — the user's prompts, earlier sessions, and in coding, relevant code — to decide when to show something to the user and what to show.

### Proactive clarification with a theory-of-mind agent

The first study targets the "before handoff" phase: getting a better picture of the user's goals and constraints. Consider a user who asks for a website. The baseline agent cheerfully builds one, and reports that it made a shopping-guidance site — which the user did not want, so the time was wasted. A better interaction: the agent consults what it already knows about the user, refines the request, and asks a relevant follow-up — "Do I need to build your academic website?" — because it knows the user is headed for a professorship. It intervenes on the prompt before doing the work instead of waiting half an hour to be corrected.

The implementation is a **theory-of-mind (ToM) agent** that augments any software-engineering agent; the software-engineering agent consults it when it believes the user's instructions are unclear. Given the initial user prompt, the ToM agent looks up what it knows about the user in a hierarchical memory: an overall user model, earlier sessions, and the raw previous session. It extracts relevant facts (for example, that the user will become a professor) and refines the prompt for the software-engineering agent — the work is for a personal website, plus notes on preferred communication.

After a new interaction, the memory is updated with the new conversation to capture new preferences, goals, or constraints. The speaker calls this a **sleep-time** capability, inspired by work on sleep-time compute, and notes a recent Anthropic blog post that discusses a similar idea of anticipating how to interact with the user through agent memory.

The system was used by developers in the wild in their daily workflows. With the ToM component, people were more likely to accept the agent's prompt rewrites. In qualitative feedback, users said it helped write out rules they already had in earlier conversations. It was most useful when the user's query was somewhat underspecified but relevant prior context existed; when the query was too vague, the ToM agent still struggled.

In the discussion, a student asks how this "sleep-time" step differs from simply giving all of the user's context to the model. The speaker answers that this system explicitly models things about the user — preferences and a kind of user profile — such as how the user likes to interact: some prefer constant interaction, while others prefer direct communication with no fluff. Those preferences are stored explicitly rather than inferred anew from a pile of sessions.

### Timing proactive suggestions: the JetBrains Fleet study

The second study, done with JetBrains, asks when to be proactive during coding. The system provides proactive suggestions both while the user is actively writing code and after the code is finished, during code review, and it is built into the JetBrains Fleet editor.

In a longitudinal five-day study, participants used the tool and the researchers collected interactions and intervention points from both settings. Over the five days, people tended to engage with more suggestions when they arrived after coding was done, during code review — evidence that timing matters for proactive interventions. Usability feedback was strong: the system was quick to learn, easy to use, and something participants said they would keep using.

The section's summary: guidelines from before the 2000s remain highly relevant today, as the class poll showed; but agent workflows create different challenges from the 2019 picture. Proactive AI is one way to improve how people interact with agents, provided the timing and form are designed carefully.

## Part 2: Learning from interactions with users

### From response preferences to trajectory preferences

Pre-agent reinforcement learning from human feedback (RLHF) collected feedback on individual responses: given a prompt, it is easy for a person to say which of two chatbot replies they prefer. With agents, the object of preference becomes a whole **trajectory** of interaction. What a user cares about is whether interacting with one version of an agent gets them to their goal — such as the coffee-shop analysis — faster or better than another version. In the opening example, most users would prefer an agent that gives helpful intermediate feedback over one that dumps a huge amount of information at the end.

The trouble is that comparing two agent versions this way requires actually interacting with both and waiting for both processes to finish. Collaboration quality is a multi-turn property, and users often do not leave explicit feedback. Earlier approaches used proxies such as task completion on unit tests or an LLM judge, but both have problems.

### Comparing agent designs with real-world interaction data

The work in this subsection asks how to optimize agent designs once they are deployed to real users. A coding agent has many moving parts — the language model, how memory is stored, reasoning and planning strategies — and the goal is to learn what actually moves downstream user satisfaction, not just test pass rates.

The framework compares two agent designs efficiently in two steps:

1. Assume a model that predicts the user's rating of an interaction.
2. Compute the effect size between the two designs using that predictor together with the interactions available, some explicitly labeled by users and some not.

The data are a set of explicitly labeled examples $(x_i, y_i)$ and a larger set of unlabeled trajectories. The estimator is framed as **prediction-powered inference (PPI)**: for a given design it combines the labeled instances with a correction term that uses both labeled and unlabeled trajectories, and compares the difference between two designs to a naive baseline that uses only the labeled feedback.

The second step needs the rating predictor. A raw trajectory is a complex object: agent actions, observations, and all user messages. The authors extract lower-dimensional features, including how many messages the user sent, properties of the agent's work such as failing to test its code, and user sentiment. A small classifier trained on these features correlates better with actual user ratings than giving the whole trajectory to an LLM judge.

The framework was deployed on OpenHands over several months with many users working across programming languages, natural languages, and task types. A detail worth noting: users sent a meaningful number of messages while working with the agent. They were not just firing off one prompt and walking away; they gave feedback and relevant information that could be extracted for predicting sentiment.

The findings:

- Changing the **model** had the largest effect, a **6–8%** difference in user ratings.
- Changing how the agent **planned** had a smaller but still significant effect.
- Truncating the memory kept in context by about **one third** produced **no significant difference** in downstream user ratings.
- Using the framework reduced confidence intervals by **up to 40%** while remaining faithful to the naive labeled-only baseline.

### Training critic models on real traces

Follow-up work asks whether the same interaction signals can train models, not only tune the harness. Real-world user–agent trajectories are segmented into units of work, and the problem is framed as semi-supervised. Inputs include the rubric-like features above plus sparse signals from users: did the code survive over time, was the pull request actually merged or closed. A **critic model** is trained to jointly predict dense and sparse outcomes.

This critic improves on several fronts:

- **Predicting real-world success** such as code survival: augmenting synthetic traces with real-world ones does better than synthetic traces alone.
- **Best-of-N on SWE-bench**: using the critic to select among outcomes achieves a higher rate than randomly selecting one.
- **Early stopping**: when the critic indicates the work is unlikely to improve, stopping early would reduce effort.

The speaker also points to an industry example: a Cursor blog post describes improving its Composer model through **real-time RL** on interaction traces from Cursor users. The post does not detail the reward design, but it says tokens from user interactions with the current checkpoint are distilled into reward signals and used to adjust the next checkpoint — implicit user feedback at a much larger scale.

The section's takeaway: when learning from user interactions, aim at task completion rather than merely what people preferred in the moment, and exploit the information in real interactions both to optimize harnesses and to train models.

> **Key takeaway**: Real interaction traces are data. Prediction-powered inference combines labeled feedback with unlabeled trajectories; a small feature-based predictor of user ratings can beat an LLM judge; changing the model had the largest effect on ratings (6–8%), planning a smaller significant effect, and cutting memory by a third no significant effect.

> **Key takeaway**: Interaction traces also train critic models and reward signals, using implicit signals such as code survival and whether pull requests were merged or closed; the Cursor example shows the same idea at a larger scale.

## Part 3: Downstream effects of long-term agent use

### Doing more tasks, understanding less

Task-completion metrics such as SWE-bench — and newer efforts that scale tasks up to replicating an entire program — say little about the effect of more autonomous systems on the people using them. In earlier work, when agents were first becoming popular, the researchers studied how increasing automation affected workflows, productivity, and subjective experience. People completed more tasks with agents than with earlier coding assistance and possibly with less effort. But when asked to rate various aspects, the biggest challenge was **understanding the work the agent had done**, compared with Copilot-style outputs. Most participants strongly agreed that the agent (OpenHands) was more useful for cognitive load and for accomplishing new tasks; the understanding gap was the difficulty, and it is not specific to OpenHands.

A follow-up study tried to quantify that effect on understanding. Participants were split into two groups and everyone completed the same kind of task: building websites.

- **Agent group:** used a more agentic workflow.
- **Chatbot group:** explicitly handicapped with only a chatbot that produces high-level syntax, forcing the users to write more of the code themselves.

Afterwards, participants took comprehension tests about the work they had done. Fixed questions or flashcards from the learning sciences would not work here, because different users write different code even for the same problem; the questions must be customized for each user. So the researchers gave an agent the user's code plus a fixed set of templates from prior work and had it generate personalized questions. Question types included:

- whether the user remembers that certain functions exist;
- which implementation corresponds to the one they actually wrote;
- what the goal or purpose of a given code snippet is.

A second part measured comprehension as the ability to build on the code: participants extended their original code to satisfy a few more requirements, working only with the less capable chatbot.

The results:

- Replicating the earlier finding, agent users solved more tasks.
- On the comprehension questions, the agent group scored **significantly lower** than the chatbot group (agents in red, chat in blue).
- On extension, agent users initially looked better, but only because they started with slightly better code; after calibrating for that starting point, they were still worse at extending the code than the chatbot group.

Asked whether the analysis normalizes for participants' initial ability, the speaker says background information was collected and added as features in the regression, with no large difference; all participants came from the same student population. Comparing senior developers with students is left for future work.

Another student asks whether the agent wrote roughly twice as much code, which would mean more code was available to comprehend. The speaker thinks that is possible but does not remember the number from the paper. The student suggests multiplying the comprehension rate by code volume; the speaker finds the point interesting and says it could still be included, since the paper had not yet been committed to ACL.

### What predicts comprehension

Digging into the code and the interactions themselves turned up strategies associated with higher comprehension:

- People who turned the requirements into actual syntax tended to do better.
- How hard they tried to prompt the agent mattered.
- How much they actually read the code mattered — whether they auto-accepted everything or checked each individual change.
- In the regression, **more lines of code** negatively affected comprehension, as did **many comments**, which agents are more likely to generate.

A student asks about the "answer key" for the comprehension questions; the speaker says it is tied to code complexity and prior software-engineering metrics, though she does not recall the exact calculation and recommends the full paper on arXiv.

### Complex code is hard for agents to build on too

A closely related recent paper shows that complex code also hurts **agent** performance when an agent builds on existing code. Comparing the resolve rate when agents build on agent-written code versus human-written code across task types, agents do worse on the agent-written code.

There are two reasons:

1. **Many more lines of code** are added.
2. More importantly, the added code often contains **unnecessary checks** — for example, validating inputs or error handling that is not needed — and this code is not properly handled in follow-up work. It is a relic of the first pass that trips up the next agent over what is actually useful.

The speaker stresses that understanding this matters for anyone building agents, and also for people entering the job market: AI skills matter increasingly for software engineers and for people who are not doing software engineering as such. The open question is how to build the skill of working well with these tools.

### Learning to work with agents: the forward-deployed-engineer study

One increasingly common role is the **forward-deployed engineer (FDE)**: not a software engineer in the traditional sense, but someone who works with customers to get AI tools integrated into their business.

The speaker previews a study that was not yet on arXiv at the time of the lecture. Over a month, computer-science students aiming at FDE jobs were given access to agents to learn these skills. They were assigned to one of two conditions — **Codex** or **Claude Code** — and worked through modules and tasks based on real-world FDE goals. Learning was self-directed with no formal instruction, and pre- and post-assessments were grounded in real-world FDE tasks. Participants were paid and received referrals to companies for real jobs, an incentive to finish the month.

The results compared the two conditions on skills companies expect of FDEs: working with customers to gather requirements, prototyping a tool to show AI can be integrated, and presenting the work. Both conditions improved from pre- to post-assessment, and the gain was larger with Claude Code than with Codex — a result the speaker found surprising.

Aggregating all participants, everyone improved from week one to week four: the person who scored lowest in the pre-assessment, who basically did not know how to use agents at all, ended up the highest scorer in the post-assessment after the month.

The speaker flags caveats: the pre- and post-assessments were only one task each, so there is per-student noise; some scores went down, and it is unclear whether those students stayed the same or did not try hard. Still, several shifts appeared between week one and week four:

- **Familiarity.** Self-reported familiarity with agents increased in both coding-agent conditions.
- **Ways of working.** Between week one and week four, a growing share of tasks fell in the middle category — shared collaboration, mostly human-led — and there was some increase in agent-led work: people learned to delegate a bit more and use the agent appropriately.
- **Oversight.** From week one (open circles) to week four (closed circles), people reviewed AI outputs more and edited them more; a smaller, non-significant increase appeared in writing more detailed prompts. That is encouraging against the earlier comprehension finding: sitting down, getting feedback, and working with agents seems to improve how people review and edit AI work.

The section's takeaway: capture how people actually use agents rather than relying only on automated metrics, measure the impact on user understanding and the ability to extend code (which translates beyond code), and use upskilling efforts to change the trajectory of how people work with agents.

### Open questions from the discussion

The Q&A surfaces several issues that remain unresolved:

- **Evaluating the "when" of proactive help.** Metrics matter more for the *what*; for *when*, the speaker suggests pilot testing, post-hoc labels from recorded interactions about when help would have been useful, and experiments that vary timing and measure task completion or satisfaction. Most such evaluations are online rather than offline. A newer study replays a trajectory one step at a time and asks the agent whether this is the moment to intervene, then checks whether it intervenes too much, too early, or not when users had marked an opportunity. Whether users can judge the counterfactual depends on the task: an unasked assumption or violated preference is easy to spot, while outcomes that hinge on the agent's action are harder.
- **Has the maintainability finding changed the speaker's own workflow?** Honestly, probably not, which she calls "maybe bad"; she does try to watch for random assumptions when reviewing code.
- **What if agents get good at building on each other's code while humans cannot follow it?** The speaker thinks it could happen; the human oversight problem remains, so verification methods and interfaces for feedback must get better, independently of whether agents can build on the code.
- **Different user populations.** Professional developers and less experienced or "vibe" coders differ in how much they interact and how they validate output. The interaction-study work tried to recruit diverse users so differences average out, but did not break results down by profile. Benchmarks calibrated to user buckets probably do not exist; SWE-chat has a skewed sample.
- **Making agents communicate so users read less.** Follow-up work extracts explicit interaction preferences and measures pushback and corrections alongside task completion.
- **New interfaces such as voice or messaging.** The speaker doubts they are the main direction; interfaces are understudied, and work concentrates on models rather than interaction interfaces, leaving room for controlled studies.
- **Do user profiles transfer across tasks?** The measured differences are aggregate over a fixed period; a sliding window would be needed as model behavior changes, and continual learning was not tackled. Older information may need discounting; model behavior changes a lot, while people's behavior may change less, but this needs evaluation.

> **Design principle**: Good collaboration is judged by whether the user reaches an informed, useful outcome, not by how autonomously the agent works end to end.

## Takeaways

- Pre-agent HCI guidelines still describe what users need; the agent era adds goal articulation before handoff, monitoring and interruption during work, and outcome checking plus follow-up afterwards. Proactive help has to be timed, not just generated.
- Delegation has a human cost: agent users solved more tasks but understood the code less and were worse at extending it. More lines of code, many comments, and unnecessary validation or error handling make code harder for both people and agents to build on.
- Skills can be learned: in a month-long FDE-style study, both Codex and Claude Code groups improved, and participants reviewed and edited AI output more by week four.

## Check your understanding

**1. Why is the coffee-shop data-science scenario used to define good collaboration, and what does the alternative workflow add?**

> **Reference answer**: Running the whole analysis end to end and handing the user a huge log and code can fail because the agent made assumptions it should have checked; the work is wasted even if the pipeline runs. The alternative has the agent generate part of the process, do an initial analysis, get feedback from the user on assumptions and on how the data was collected — checks the user can make on a few data points — and then continue. Good collaboration supports the user's own process, completes subtasks, and scaffolds user involvement so domain knowledge and feedback enter the loop; the outcome is judged by whether the final result is useful to the user.

**2. According to the 2019 guidelines and the class poll, which phases matter in agent interactions, and what changed from the pre-agent era?**

> **Reference answer**: The guidelines map to before handoff (uncertainty about the user's goal, scoping the task, communicating what the system can do and how well), while the agent works (attention and timing, intervening or terminating, contextually relevant information, invoking or dismissing the agent), and when reviewing (cost of poor guesses, refining results, efficient correction, understanding why the system acted). In the poll, 76% picked uncertainty about user goals and 55% picked better retaining recent interactions. Compared with the pre-agent era, the agent era adds articulating goals and constraints before the handoff, monitoring or interrupting a running agent instead of waiting for a prediction, and checking outcomes and requesting follow-up instead of merely accepting or overriding a prediction.

**3. How does the theory-of-mind agent change the website request, and when does it help most?**

> **Reference answer**: Without it, an agent asked to "create a website" might build a shopping-guidance site the user never wanted. The ToM agent consults hierarchical memory about the user — an overall user model, prior sessions, and raw previous session data — finds relevant facts such as the user becoming a professor, and refines the prompt (for example, a personal website, plus communication preferences) or asks a clarifying question before doing the work. After new conversations the memory is updated (the "sleep-time" step). In the wild, users were more likely to accept the rewritten prompts; it helped most when the query was somewhat underspecified but relevant prior context existed, and struggled when the query was too vague.

**4. Why is comparing two agent designs from real interactions hard, and how does the prediction-powered inference framework address it?**

> **Reference answer**: For agents, the unit of preference is a multi-turn trajectory rather than a single response; comparing two designs directly would require interacting with both and waiting for both to finish, and users often give no explicit feedback. Proxies like unit tests or LLM judges have problems. The framework trains a small predictor of user ratings from trajectory features (number of user messages, whether the agent failed to test code, user sentiment) and combines labeled feedback with unlabeled trajectories in a PPI estimator with a correction term, estimating the difference in user satisfaction between designs. In the OpenHands deployment, changing the model gave the largest effect (6–8% difference in ratings), changing planning had a smaller significant effect, truncating memory by about a third had no significant effect, and confidence intervals shrank by up to 40%.

**5. In the website-building study, what did the agent group gain and what did it lose? How were comprehension questions made comparable across users?**

> **Reference answer**: The agent group solved more tasks, replicating earlier work, but scored significantly lower on comprehension questions and, after calibrating for their slightly better starting code, were worse at extending the code than the chatbot-only group. Because different users write different code, fixed flashcards would not work; the researchers used an agent to generate personalized questions from each user's own code plus fixed templates, covering function recall, which implementation was theirs, and the purpose of code snippets, followed by an extension task using the less capable chatbot.

**6. What did the forward-deployed-engineer study find, and what caveats does the speaker attach to it?**

> **Reference answer**: In a month-long self-directed study, CS students aiming at FDE roles used either Codex or Claude Code on modules based on real-world FDE goals, with pre- and post-assessments on skills such as gathering customer requirements, prototyping a tool, and presenting work. Both groups improved, with a larger gain for the Claude Code condition; aggregated across participants everyone improved from week one to week four, and the lowest pre-assessment scorer became the highest post-assessment scorer. Participants also reported greater familiarity with agents, shifted toward shared human-led and some agent-led collaboration, and reviewed and edited AI outputs more by week four (detailed prompting rose less and not significantly). Caveats: each assessment was only one task, so there is per-student noise, some scores went down, and the study did not force effort.

## Connections

This lecture follows the previous one on multi-agent interaction: its theme of agents interacting with people — user simulators, communication conventions, calibration — is the same territory viewed from the human side. It also picks up directly from the OpenHands lecture's interface experiment, where agent users finished tasks faster but complained that watching the agent was boring and verifying its work was hard; the three parts here (interaction design, learning from interaction traces, and effects on understanding) elaborate those two complaints. Part 2 starts from RLHF-style preference feedback covered earlier in the course and moves the unit of feedback from responses to trajectories.