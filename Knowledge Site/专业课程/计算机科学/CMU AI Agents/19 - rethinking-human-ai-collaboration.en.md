---
slug: "19-rethinking-human-ai-collaboration"
title: "Rethinking Human–AI Collaboration in the Agentic Era"
summary: "Guest lecture by Valerie Chen on human–agent collaboration: designing interactions that clarify goals and time proactive help, learning from real interaction traces to compare and improve agent designs, and measuring how delegation affects human understanding and skill."
updatedAt: "2026-12-19"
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

This is a guest lecture by **Valerie Chen**, then a postdoc at Stanford, previously a PhD student at CMU's Machine Learning Department working on human–AI interaction from code assistance to agents, and headed to UIUC as an assistant professor ([0:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=0s)). Her goal is to bring the pre-agent literature on human–AI interaction and collaboration back into the conversation: what is still relevant, what may no longer be, and what new challenges agents create ([1:21](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=81s)). Coding agents are the running example, but the instructor notes that the lessons transfer to other agent workflows ([1:47](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=107s)).

The talk opens with a scenario ([2:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=132s)). A user wants to open a coffee shop and has some data for deciding how to invest; they ask a data-science agent for help. The agent proposes a sensible high-level plan — read the data, clean it, run exploratory data analysis — and the user says "sounds good, go ahead" ([2:36](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=156s)). A long time later the agent dumps a huge log of work and a pile of code. On inspection, the user finds assumptions the agent should have clarified, and much of the work was for nothing ([3:04](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=184s), [3:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=195s)).

A helpful collaborative agent should not simply run the analysis end to end and hand a data scientist a dump to review, only for them to discover it is not useful ([3:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=208s)). It would do better to generate part of the process, run an initial analysis, get the user's feedback to verify assumptions and how the data was collected — checks the user can make easily on a few data points — and then continue ([3:53](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=233s)). The aim is an agent that supports the user's own analysis process, completes subtasks fully, and scaffolds ways for the user to get involved so their domain knowledge and feedback enter the loop ([4:02](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=242s), [4:23](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=263s)). The same pattern applies to math, science, education, and finance ([4:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=275s)).

Why the pre-agent playbook no longer suffices ([4:51](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=291s)):

| | Pre-agent era | Agent era |
| --- | --- | --- |
| Workflow | Largely human-driven, with a well-defined moment to call the model | Interleaved actions and handoffs: the user acts, hands off, gives feedback or follow-up prompts, and the agent does more work |
| Invoking the model | The user knows exactly when, e.g., a classification model | Many handoffs, and the agent should behave differently at each one |
| Verification | Easy: check the prediction for one specific case | Check assumptions, intermediate progress, and outcomes; request follow-up work |
| New challenge | — | Articulating goals and constraints; monitoring and interrupting a running agent; checking what it did |

The instructor also places this in a larger picture: model launches are pitched as models standing on their own, yet in practice people use them inside collaborative, application-embedded contexts ([6:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=372s)). A quick show of hands about Codex, Cursor, Claude Code, and ChatGPT illustrates how quickly coding practice changed ([6:42](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=402s)).

The lecture has three parts ([7:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=445s)):

1. **Designing the interaction** — how to build the right kinds of interactions for agentic contexts.
2. **Learning from interactions** — how to learn from users' interactions with agents.
3. **Downstream effects** — how long-term agent use changes the people who use it.

## Timeline

| Time | Topic |
| --- | --- |
| [0:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=0s) | Guest lecture by Valerie Chen on rethinking human–AI collaboration in the agentic era |
| [2:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=132s) | Coffee-shop data-science scenario: end-to-end delivery versus checking assumptions mid-way |
| [8:30](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=510s) | Mixed-initiative interaction from 1999 HCI, and the 2019 human–AI interaction guidelines |
| [15:37](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=937s) | Mapping guidelines to three phases: before handoff, while the agent works, when reviewing |
| [20:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1252s) | A theory-of-mind agent that uses user memory to clarify goals before acting |
| [24:40](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1480s) | JetBrains Fleet: five-day study of proactive suggestions while coding and during code review |
| [31:55](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1915s) | Comparing agent designs from real interaction trajectories, deployed on OpenHands |
| [43:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2636s) | Comprehension study: agent users versus chatbot-only users building websites |
| [52:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3135s) | Complex code is harder to build on for agents too, not only for people |
| [54:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3292s) | Forward-deployed-engineer upskilling study: a month with Codex or Claude Code |

## Part 1: Designing the interaction

### Mixed-initiative interaction: the long history behind today's guidelines

The speaker reaches back to the HCI literature of 1999, to **mixed-initiative interaction**: a flexible interaction strategy in which each agent — human or computer — contributes what it is best suited for at the most appropriate time ([8:30](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=510s)). Eric Horvitz's 1999 paper *Principles of Mixed-Initiative User Interfaces* is the best-known example: it discusses Microsoft Outlook and how to time interactions with a user based on what the system knows about them, such as how they schedule appointments ([9:18](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=558s)). The lecture notes that this is the pre-LLM ancestor of the personal assistants people are trying to build now ([9:47](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=587s)). Horvitz's principles range from the early stages of an interaction, where the system needs to understand the user's goals, through the interaction itself ([10:03](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=603s)).

A 2019 follow-up by Amershi and colleagues took those principles, which had not been grounded in user studies or products, and reorganized them into categories: what to consider initially, during interactions, when the AI is wrong, and over time ([10:39](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=639s)). Participants across Microsoft gave feedback on the guidelines against the products they worked on — which aspects were relevant, and how clear each statement was — to refine the list for anyone building human–AI interactions ([11:14](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=674s), [11:31](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=691s)). The 2019 work became a seminal reference for HCI researchers ([12:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=720s)), and the speaker later uses both Horvitz's and Amershi's guidelines in her mapping ([16:10](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=970s)).

She then polls the class on what current agents need to improve most, using options distilled from the 1999 and 2019 guidelines ([12:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=744s)). The results show that the old concerns remain current ([14:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=874s)):

- **76%** chose accounting for uncertainty in user goals;
- **55%** chose better retaining recent interactions;
- others chose reducing the cost of incorrect guesses and supporting interaction to refine results.

The guidelines map onto three phases of the interaction ([15:37](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=937s)):

| Phase | What the user needs | What the agent or interface should do |
| --- | --- | --- |
| Before handing off to the agent | Uncertainty about the user's goal; understanding the scope; knowing what the system can do and how well | Appropriately scope the task; make the system's capabilities and limits clear ([16:10](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=970s)) |
| While the agent is working | Attention and timing; ability to intervene and terminate; contextually relevant information; efficient invoking and dismissing of the agent | Let users monitor progress, interrupt, hand work back, and return to the agent when needed ([16:29](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=989s)) |
| When reviewing the work | Cost of poor guesses; refining the results; continuing to learn from additional observations; correcting the agent efficiently; understanding why the system did what it did | Support cheap correction, explanation, and follow-up ([16:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1016s), [17:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1040s)) |

The agent era changes the content of these phases even though the categories survive ([17:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1055s)). Before, the system was a predefined service; now users must articulate goals and constraints. During, users used to wait for a prediction; now they monitor progress or interrupt work. After, they used to accept or override a prediction; now they check outcomes and may request follow-up work.

The direction the speaker has been pursuing is to move from **reactive** systems to **proactive** ones ([18:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1114s)). Instead of waiting for a prompt and then responding, an agent can draw on context — the user's prompts, earlier sessions, and in coding, relevant code — to decide when to show something to the user and what to show ([19:05](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1145s), [19:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1165s)).

### Proactive clarification with a theory-of-mind agent

The first study targets the "before handoff" phase: getting a better picture of the user's goals and constraints ([19:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1178s)). Consider a user who asks for a website. The baseline agent cheerfully builds one, and reports that it made a shopping-guidance site — which the user did not want, so the time was wasted ([20:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1200s)). A better interaction: the agent consults what it already knows about the user, refines the request, and asks a relevant follow-up — "Do I need to build your academic website?" — because it knows the user is headed for a professorship. It intervenes on the prompt before doing the work instead of waiting half an hour to be corrected ([20:32](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1232s)).

The implementation is a **theory-of-mind (ToM) agent** that augments any software-engineering agent; the software-engineering agent consults it when it believes the user's instructions are unclear ([20:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1252s), [21:13](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1273s)). Given the initial user prompt, the ToM agent looks up what it knows about the user in a hierarchical memory: an overall user model, earlier sessions, and the raw previous session. It extracts relevant facts (for example, that the user will become a professor) and refines the prompt for the software-engineering agent — the work is for a personal website, plus notes on preferred communication ([21:13](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1273s), [21:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1294s)).

After a new interaction, the memory is updated with the new conversation to capture new preferences, goals, or constraints ([22:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1332s)). The speaker calls this a **sleep-time** capability, inspired by work on sleep-time compute, and notes a recent Anthropic blog post that discusses a similar idea of anticipating how to interact with the user through agent memory ([22:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1355s)).

The system was used by developers in the wild in their daily workflows ([22:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1376s)). With the ToM component, people were more likely to accept the agent's prompt rewrites. In qualitative feedback, users said it helped write out rules they already had in earlier conversations ([23:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1400s)). It was most useful when the user's query was somewhat underspecified but relevant prior context existed; when the query was too vague, the ToM agent still struggled ([23:44](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1424s)).

In the discussion, a student asks how this "sleep-time" step differs from simply giving all of the user's context to the model ([26:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1606s)). The speaker answers that this system explicitly models things about the user — preferences and a kind of user profile — such as how the user likes to interact: some prefer constant interaction, while others prefer direct communication with no fluff. Those preferences are stored explicitly rather than inferred anew from a pile of sessions ([27:07](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1627s), [27:19](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1639s), [27:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1672s)).

### Timing proactive suggestions: the JetBrains Fleet study

The second study, done with JetBrains, asks when to be proactive during coding ([24:13](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1453s)). The system provides proactive suggestions both while the user is actively writing code and after the code is finished, during code review, and it is built into the JetBrains Fleet editor ([24:40](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1480s)).

In a longitudinal five-day study, participants used the tool and the researchers collected interactions and intervention points from both settings ([24:40](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1480s)). Over the five days, people tended to engage with more suggestions when they arrived after coding was done, during code review — evidence that timing matters for proactive interventions ([24:58](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1498s), [25:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1524s)). Usability feedback was strong: the system was quick to learn, easy to use, and something participants said they would keep using ([25:53](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1553s)).

The section's summary: guidelines from before the 2000s remain highly relevant today, as the class poll showed; but agent workflows create different challenges from the 2019 picture. Proactive AI is one way to improve how people interact with agents, provided the timing and form are designed carefully ([26:16](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1576s)).

## Part 2: Learning from interactions with users

### From response preferences to trajectory preferences

Pre-agent reinforcement learning from human feedback (RLHF) collected feedback on individual responses: given a prompt, it is easy for a person to say which of two chatbot replies they prefer ([28:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1726s)). With agents, the object of preference becomes a whole **trajectory** of interaction ([29:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1755s)). What a user cares about is whether interacting with one version of an agent gets them to their goal — such as the coffee-shop analysis — faster or better than another version ([29:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1778s)). In the opening example, most users would prefer an agent that gives helpful intermediate feedback over one that dumps a huge amount of information at the end ([29:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1796s)).

The trouble is that comparing two agent versions this way requires actually interacting with both and waiting for both processes to finish ([30:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1815s)). Collaboration quality is a multi-turn property ([30:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1828s)), and users often do not leave explicit feedback. Earlier approaches used proxies such as task completion on unit tests or an LLM judge, but both have problems ([30:47](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1847s)).

### Comparing agent designs with real-world interaction data

The work in this subsection asks how to optimize agent designs once they are deployed to real users ([31:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1872s)). A coding agent has many moving parts — the language model, how memory is stored, reasoning and planning strategies — and the goal is to learn what actually moves downstream user satisfaction, not just test pass rates ([31:41](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1901s)).

The framework compares two agent designs efficiently in two steps ([31:55](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1915s)):

1. Assume a model that predicts the user's rating of an interaction.
2. Compute the effect size between the two designs using that predictor together with the interactions available, some explicitly labeled by users and some not ([32:23](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1943s)).

The data are a set of explicitly labeled examples $(x_i, y_i)$ and a larger set of unlabeled trajectories ([32:49](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1969s)). The estimator is framed as **prediction-powered inference (PPI)**: for a given design it combines the labeled instances with a correction term that uses both labeled and unlabeled trajectories, and compares the difference between two designs to a naive baseline that uses only the labeled feedback ([33:07](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1987s), [33:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2008s)).

The second step needs the rating predictor. A raw trajectory is a complex object: agent actions, observations, and all user messages ([33:58](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2038s)). The authors extract lower-dimensional features, including how many messages the user sent, properties of the agent's work such as failing to test its code, and user sentiment ([34:17](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2057s)). A small classifier trained on these features correlates better with actual user ratings than giving the whole trajectory to an LLM judge ([34:43](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2083s)).

The framework was deployed on OpenHands over several months with many users working across programming languages, natural languages, and task types ([35:06](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2106s), [35:29](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2129s)). A detail worth noting: users sent a meaningful number of messages while working with the agent. They were not just firing off one prompt and walking away; they gave feedback and relevant information that could be extracted for predicting sentiment ([36:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2160s)).

The findings ([36:09](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2169s)):

- Changing the **model** had the largest effect, a **6–8%** difference in user ratings.
- Changing how the agent **planned** had a smaller but still significant effect.
- Truncating the memory kept in context by about **one third** produced **no significant difference** in downstream user ratings ([36:37](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2197s)).
- Using the framework reduced confidence intervals by **up to 40%** while remaining faithful to the naive labeled-only baseline ([37:03](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2223s)).

### Training critic models on real traces

Follow-up work asks whether the same interaction signals can train models, not only tune the harness ([37:30](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2250s)). Real-world user–agent trajectories are segmented into units of work, and the problem is framed as semi-supervised ([37:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2274s)). Inputs include the rubric-like features above plus sparse signals from users: did the code survive over time, was the pull request actually merged or closed ([38:18](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2298s)). A **critic model** is trained to jointly predict dense and sparse outcomes.

This critic improves on several fronts ([38:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2318s)):

- **Predicting real-world success** such as code survival: augmenting synthetic traces with real-world ones does better than synthetic traces alone ([38:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2334s)).
- **Best-of-N on SWE-bench**: using the critic to select among outcomes achieves a higher rate than randomly selecting one.
- **Early stopping**: when the critic indicates the work is unlikely to improve, stopping early would reduce effort ([39:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2360s)).

The speaker also points to an industry example: a Cursor blog post describes improving its Composer model through **real-time RL** on interaction traces from Cursor users ([39:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2360s)). The post does not detail the reward design, but it says tokens from user interactions with the current checkpoint are distilled into reward signals and used to adjust the next checkpoint — implicit user feedback at a much larger scale ([39:51](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2391s), [40:14](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2414s)).

The section's takeaway: when learning from user interactions, aim at task completion rather than merely what people preferred in the moment, and exploit the information in real interactions both to optimize harnesses and to train models ([40:32](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2432s), [40:48](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2448s)).

## Part 3: Downstream effects of long-term agent use

### Doing more tasks, understanding less

Task-completion metrics such as SWE-bench — and newer efforts that scale tasks up to replicating an entire program — say little about the effect of more autonomous systems on the people using them ([41:39](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2499s), [42:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2532s)). In earlier work, when agents were first becoming popular, the researchers studied how increasing automation affected workflows, productivity, and subjective experience ([42:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2532s), [42:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2558s)). People completed more tasks with agents than with earlier coding assistance and possibly with less effort. But when asked to rate various aspects, the biggest challenge was **understanding the work the agent had done**, compared with Copilot-style outputs ([42:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2558s)). Most participants strongly agreed that the agent (OpenHands) was more useful for cognitive load and for accomplishing new tasks; the understanding gap was the difficulty, and it is not specific to OpenHands ([43:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2588s)).

A follow-up study tried to quantify that effect on understanding ([43:31](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2611s)). Participants were split into two groups and everyone completed the same kind of task: building websites ([43:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2636s)).

- **Agent group:** used a more agentic workflow.
- **Chatbot group:** explicitly handicapped with only a chatbot that produces high-level syntax, forcing the users to write more of the code themselves ([44:27](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2667s)).

Afterwards, participants took comprehension tests about the work they had done ([44:27](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2667s)). Fixed questions or flashcards from the learning sciences would not work here, because different users write different code even for the same problem; the questions must be customized for each user ([44:57](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2697s)). So the researchers gave an agent the user's code plus a fixed set of templates from prior work and had it generate personalized questions ([45:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2720s)). Question types included:

- whether the user remembers that certain functions exist;
- which implementation corresponds to the one they actually wrote;
- what the goal or purpose of a given code snippet is ([45:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2720s)).

A second part measured comprehension as the ability to build on the code: participants extended their original code to satisfy a few more requirements, working only with the less capable chatbot ([45:45](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2745s), [46:16](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2776s)).

The results ([46:16](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2776s)):

- Replicating the earlier finding, agent users solved more tasks ([46:32](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2792s)).
- On the comprehension questions, the agent group scored **significantly lower** than the chatbot group (agents in red, chat in blue) ([46:32](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2792s)).
- On extension, agent users initially looked better, but only because they started with slightly better code; after calibrating for that starting point, they were still worse at extending the code than the chatbot group ([46:50](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2810s), [47:07](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2827s)).

Asked whether the analysis normalizes for participants' initial ability, the speaker says background information was collected and added as features in the regression, with no large difference; all participants came from the same student population. Comparing senior developers with students is left for future work ([47:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2845s), [47:40](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2860s), [47:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2874s)).

Another student asks whether the agent wrote roughly twice as much code, which would mean more code was available to comprehend ([48:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2900s)). The speaker thinks that is possible but does not remember the number from the paper ([48:49](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2929s)). The student suggests multiplying the comprehension rate by code volume; the speaker finds the point interesting and says it could still be included, since the paper had not yet been committed to ACL ([49:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2964s), [49:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2986s)).

### What predicts comprehension

Digging into the code and the interactions themselves turned up strategies associated with higher comprehension ([49:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2986s), [50:05](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3005s)):

- People who turned the requirements into actual syntax tended to do better.
- How hard they tried to prompt the agent mattered.
- How much they actually read the code mattered — whether they auto-accepted everything or checked each individual change.
- In the regression, **more lines of code** negatively affected comprehension, as did **many comments**, which agents are more likely to generate ([50:36](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3036s)).

A student asks about the "answer key" for the comprehension questions; the speaker says it is tied to code complexity and prior software-engineering metrics, though she does not recall the exact calculation and recommends the full paper on arXiv ([51:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3068s), [51:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3098s)).

### Complex code is hard for agents to build on too

A closely related recent paper shows that complex code also hurts **agent** performance when an agent builds on existing code ([51:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3106s)). Comparing the resolve rate when agents build on agent-written code versus human-written code across task types, agents do worse on the agent-written code ([52:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3135s)).

There are two reasons ([52:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3154s)):

1. **Many more lines of code** are added.
2. More importantly, the added code often contains **unnecessary checks** — for example, validating inputs or error handling that is not needed — and this code is not properly handled in follow-up work. It is a relic of the first pass that trips up the next agent over what is actually useful ([53:04](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3184s)).

The speaker stresses that understanding this matters for anyone building agents, and also for people entering the job market: AI skills matter increasingly for software engineers and for people who are not doing software engineering as such ([53:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3214s), [53:50](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3230s)). The open question is how to build the skill of working well with these tools ([54:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3265s)).

### Learning to work with agents: the forward-deployed-engineer study

One increasingly common role is the **forward-deployed engineer (FDE)**: not a software engineer in the traditional sense, but someone who works with customers to get AI tools integrated into their business ([54:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3265s)).

The speaker previews a study that was not yet on arXiv at the time of the lecture ([54:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3292s)). Over a month, computer-science students aiming at FDE jobs were given access to agents to learn these skills ([55:23](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3323s)). They were assigned to one of two conditions — **Codex** or **Claude Code** — and worked through modules and tasks based on real-world FDE goals ([55:23](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3323s)). Learning was self-directed with no formal instruction, and pre- and post-assessments were grounded in real-world FDE tasks ([55:50](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3350s)). Participants were paid and received referrals to companies for real jobs, an incentive to finish the month ([56:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3375s)).

The results compared the two conditions on skills companies expect of FDEs: working with customers to gather requirements, prototyping a tool to show AI can be integrated, and presenting the work ([56:33](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3393s)). Both conditions improved from pre- to post-assessment, and the gain was larger with Claude Code than with Codex — a result the speaker found surprising ([57:04](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3424s)).

Aggregating all participants, everyone improved from week one to week four: the person who scored lowest in the pre-assessment, who basically did not know how to use agents at all, ended up the highest scorer in the post-assessment after the month ([57:30](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3450s), [57:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3476s)).

The speaker flags caveats ([58:29](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3509s)): the pre- and post-assessments were only one task each, so there is per-student noise; some scores went down, and it is unclear whether those students stayed the same or did not try hard ([58:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3534s)). Still, several shifts appeared between week one and week four:

- **Familiarity.** Self-reported familiarity with agents increased in both coding-agent conditions ([59:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3564s)).
- **Ways of working.** Between week one and week four, a growing share of tasks fell in the middle category — shared collaboration, mostly human-led — and there was some increase in agent-led work: people learned to delegate a bit more and use the agent appropriately ([59:43](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3583s), [1:00:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3612s)).
- **Oversight.** From week one (open circles) to week four (closed circles), people reviewed AI outputs more and edited them more; a smaller, non-significant increase appeared in writing more detailed prompts ([1:00:21](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3621s), [1:00:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3646s)). That is encouraging against the earlier comprehension finding: sitting down, getting feedback, and working with agents seems to improve how people review and edit AI work ([1:01:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3668s)).

The section's takeaway: capture how people actually use agents rather than relying only on automated metrics, measure the impact on user understanding and the ability to extend code (which translates beyond code), and use upskilling efforts to change the trajectory of how people work with agents ([1:01:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3668s), [1:01:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3688s), [1:01:48](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3708s)).

### Open questions from the discussion

The Q&A surfaces several issues that remain unresolved:

- **Evaluating the "when" of proactive help.** Metrics matter more for the *what*; for *when*, the speaker suggests pilot testing, post-hoc labels from recorded interactions about when help would have been useful, and experiments that vary timing and measure task completion or satisfaction ([1:02:33](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3753s), [1:03:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3780s), [1:03:16](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3796s)). Most such evaluations are online rather than offline ([1:03:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3836s)). A newer study replays a trajectory one step at a time and asks the agent whether this is the moment to intervene, then checks whether it intervenes too much, too early, or not when users had marked an opportunity ([1:04:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3840s), [1:04:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3865s)). Whether users can judge the counterfactual depends on the task: an unasked assumption or violated preference is easy to spot, while outcomes that hinge on the agent's action are harder ([1:04:47](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3887s), [1:05:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3924s)).
- **Has the maintainability finding changed the speaker's own workflow?** Honestly, probably not, which she calls "maybe bad"; she does try to watch for random assumptions when reviewing code ([1:05:57](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3957s), [1:06:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3980s)).
- **What if agents get good at building on each other's code while humans cannot follow it?** The speaker thinks it could happen; the human oversight problem remains, so verification methods and interfaces for feedback must get better, independently of whether agents can build on the code ([1:07:17](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4037s), [1:08:19](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4099s), [1:08:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4126s)).
- **Different user populations.** Professional developers and less experienced or "vibe" coders differ in how much they interact and how they validate output ([1:09:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4148s), [1:09:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4175s)). The interaction-study work tried to recruit diverse users so differences average out, but did not break results down by profile ([1:10:01](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4201s), [1:10:26](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4226s)). Benchmarks calibrated to user buckets probably do not exist; SWE-chat has a skewed sample ([1:10:37](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4237s), [1:10:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4256s)).
- **Making agents communicate so users read less.** Follow-up work extracts explicit interaction preferences and measures pushback and corrections alongside task completion ([1:11:13](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4273s), [1:11:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4312s), [1:12:21](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4341s)).
- **New interfaces such as voice or messaging.** The speaker doubts they are the main direction; interfaces are understudied, and work concentrates on models rather than interaction interfaces, leaving room for controlled studies ([1:12:33](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4353s), [1:12:55](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4375s), [1:13:14](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4394s)).
- **Do user profiles transfer across tasks?** The measured differences are aggregate over a fixed period; a sliding window would be needed as model behavior changes, and continual learning was not tackled. Older information may need discounting; model behavior changes a lot, while people's behavior may change less, but this needs evaluation ([1:13:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4415s), [1:13:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4434s), [1:14:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4468s)).

## Takeaways

- Good collaboration is judged by whether the user reaches an informed, useful outcome, not by how autonomously the agent works end to end.
- Pre-agent HCI guidelines still describe what users need; the agent era adds goal articulation before handoff, monitoring and interruption during work, and outcome checking plus follow-up afterwards. Proactive help has to be timed, not just generated.
- Real interaction traces are data. Prediction-powered inference combines labeled feedback with unlabeled trajectories; a small feature-based predictor of user ratings can beat an LLM judge; changing the model had the largest effect on ratings (6–8%), planning a smaller significant effect, and cutting memory by a third no significant effect.
- Interaction traces also train critic models and reward signals, using implicit signals such as code survival and whether pull requests were merged or closed; the Cursor example shows the same idea at a larger scale.
- Delegation has a human cost: agent users solved more tasks but understood the code less and were worse at extending it. More lines of code, many comments, and unnecessary validation or error handling make code harder for both people and agents to build on.
- Skills can be learned: in a month-long FDE-style study, both Codex and Claude Code groups improved, and participants reviewed and edited AI output more by week four.

## Check your understanding

**1. Why is the coffee-shop data-science scenario used to define good collaboration, and what does the alternative workflow add?**

Reference answer: Running the whole analysis end to end and handing the user a huge log and code can fail because the agent made assumptions it should have checked; the work is wasted even if the pipeline runs. The alternative has the agent generate part of the process, do an initial analysis, get feedback from the user on assumptions and on how the data was collected — checks the user can make on a few data points — and then continue. Good collaboration supports the user's own process, completes subtasks, and scaffolds user involvement so domain knowledge and feedback enter the loop; the outcome is judged by whether the final result is useful to the user.

**2. According to the 2019 guidelines and the class poll, which phases matter in agent interactions, and what changed from the pre-agent era?**

Reference answer: The guidelines map to before handoff (uncertainty about the user's goal, scoping the task, communicating what the system can do and how well), while the agent works (attention and timing, intervening or terminating, contextually relevant information, invoking or dismissing the agent), and when reviewing (cost of poor guesses, refining results, efficient correction, understanding why the system acted). In the poll, 76% picked uncertainty about user goals and 55% picked better retaining recent interactions. Compared with the pre-agent era, the agent era adds articulating goals and constraints before the handoff, monitoring or interrupting a running agent instead of waiting for a prediction, and checking outcomes and requesting follow-up instead of merely accepting or overriding a prediction.

**3. How does the theory-of-mind agent change the website request, and when does it help most?**

Reference answer: Without it, an agent asked to "create a website" might build a shopping-guidance site the user never wanted. The ToM agent consults hierarchical memory about the user — an overall user model, prior sessions, and raw previous session data — finds relevant facts such as the user becoming a professor, and refines the prompt (for example, a personal website, plus communication preferences) or asks a clarifying question before doing the work. After new conversations the memory is updated (the "sleep-time" step). In the wild, users were more likely to accept the rewritten prompts; it helped most when the query was somewhat underspecified but relevant prior context existed, and struggled when the query was too vague.

**4. Why is comparing two agent designs from real interactions hard, and how does the prediction-powered inference framework address it?**

Reference answer: For agents, the unit of preference is a multi-turn trajectory rather than a single response; comparing two designs directly would require interacting with both and waiting for both to finish, and users often give no explicit feedback. Proxies like unit tests or LLM judges have problems. The framework trains a small predictor of user ratings from trajectory features (number of user messages, whether the agent failed to test code, user sentiment) and combines labeled feedback with unlabeled trajectories in a PPI estimator with a correction term, estimating the difference in user satisfaction between designs. In the OpenHands deployment, changing the model gave the largest effect (6–8% difference in ratings), changing planning had a smaller significant effect, truncating memory by about a third had no significant effect, and confidence intervals shrank by up to 40%.

**5. In the website-building study, what did the agent group gain and what did it lose? How were comprehension questions made comparable across users?**

Reference answer: The agent group solved more tasks, replicating earlier work, but scored significantly lower on comprehension questions and, after calibrating for their slightly better starting code, were worse at extending the code than the chatbot-only group. Because different users write different code, fixed flashcards would not work; the researchers used an agent to generate personalized questions from each user's own code plus fixed templates, covering function recall, which implementation was theirs, and the purpose of code snippets, followed by an extension task using the less capable chatbot.

**6. What did the forward-deployed-engineer study find, and what caveats does the speaker attach to it?**

Reference answer: In a month-long self-directed study, CS students aiming at FDE roles used either Codex or Claude Code on modules based on real-world FDE goals, with pre- and post-assessments on skills such as gathering customer requirements, prototyping a tool, and presenting work. Both groups improved, with a larger gain for the Claude Code condition; aggregated across participants everyone improved from week one to week four, and the lowest pre-assessment scorer became the highest post-assessment scorer. Participants also reported greater familiarity with agents, shifted toward shared human-led and some agent-led collaboration, and reviewed and edited AI outputs more by week four (detailed prompting rose less and not significantly). Caveats: each assessment was only one task, so there is per-student noise, some scores went down, and the study did not force effort.

## Connections

This lecture follows the previous one on multi-agent interaction: its theme of agents interacting with people — user simulators, communication conventions, calibration — is the same territory viewed from the human side. It also picks up directly from the OpenHands lecture's interface experiment, where agent users finished tasks faster but complained that watching the agent was boring and verifying its work was hard; the three parts here (interaction design, learning from interaction traces, and effects on understanding) elaborate those two complaints. Part 2 starts from RLHF-style preference feedback covered earlier in the course and moves the unit of feedback from responses to trajectories.