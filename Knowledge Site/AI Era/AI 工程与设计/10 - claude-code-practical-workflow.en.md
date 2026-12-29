---
slug: 10-claude-code-practical-workflow
title: "Claude Code in Practice: From One Conversation to a Repeatable Workflow"
summary: "Duncan Rogoff breaks everyday Claude Code use into five moves: an index-style context system, choosing between an SOP and an end goal, planning before building, a seven-part goal prompt, and turning a proven workflow into a skill that keeps improving."
updatedAt: 2026-12-26
content_type: technical-tutorial
categories:
  - ai-era
tags:
  - claude-code
  - context-engineering
  - prompt-design
  - skills
  - workflow
sources:
  - kind: video
    title: "Give Me 13 Minutes and I'll Make You Disgustingly Good With Claude"
    url: "https://www.youtube.com/watch?v=OUbEeJOxjyw"
    author: "Duncan Rogoff"
    publishedAt: "2026-11-16"
---

## The problem this workflow solves

The video opens with two ways to use Claude. In a chat window you ask a question and get an answer, and the output mostly stops at text. Claude Code can create files, build a website, write a post, and run repeatable tasks. Duncan Rogoff says he has never written a line of code by hand and now does most of his work in Claude Code; he was an art director for brands including Apple, PlayStation and Nissan, and now runs a Claude Code learning community with more than 8,000 members.

If you use the Claude desktop app, the video says it is already built in: click the Code tab at the top. He stresses that using Claude Code does not mean you have to code; talk to it like a new hire and give it clear instructions, and it works much better.

His claim is that most people get generic output not because the model is weak but because they brief it differently. The differences are in four things: the context you give it, the kind of instruction you give it, whether you plan first, and whether you turn one success into a reusable process. The video demonstrates five moves in that order. These notes follow the same order and add a "which one should I use?" judgment at each fork.

Scope first: the feature descriptions below follow the video's demo (recorded around November 2026). Claude Code's entry points, plan mode, and skill folder/file conventions can change between versions. The video is also promotional: the paid community and free goal skill the author promotes are his own offerings with their own terms, not part of Claude. These notes take the method and do not treat the video's speed numbers as promises.

![Five-step workflow from context and plan through brief and build to a skill, with a dashed loop back to the next run](/images/claude-code-practical-workflow/claude-code-workflow-loop.svg)

*Figure. How one successful run becomes the starting point for the next; the skill carries what worked back to the start of the loop.*

## Timeline

| Time | Topic |
| --- | --- |
| 0:00 | Chat uses a small fraction of Claude; Claude Code produces files and websites directly |
| 1:31 | Two instruction types: a fixed-path SOP and an end goal that names only the destination |
| 2:42 | `CLAUDE.md` is read every session; turn it into an index plus single-topic files |
| 4:33 | Plan mode lets the human see the plan; Boris Cherny says models can plan on their own |
| 6:04 | The seven parts of a goal prompt: goal and why, quality bar, tools, freedom, self-check, delivery, autonomy |
| 7:00 | The same "wonders of milk" website, briefed two ways |
| 8:28 | Three things a skill needs: when to use it, the real order of steps, and what done looks like |
| 9:19 | The more reliable route: turn a conversation that just worked into a skill |
| 10:48 | Iteration questions: what works, what could be better, what is missing, how will people use it |
| 11:21 | Video editing: define good and give references, then split into script, design, storyboard, animation |

## Decide first: are you giving an SOP or a goal?

The video separates instructions into two kinds.

**An SOP (standard operating procedure)** is for work whose path is already known. His example is a contact form: someone submits the form, you take their contact information and add it to the CRM (the customer list), then use their answers to a few qualifying questions to send one email to qualified leads and a different email to the rest. Every step and every branch is decided in advance. He says SOPs have partly replaced no-code automation for him.

**An end goal** is for work where you know the result you want but do not want to specify the path. You name the destination and the model works toward it from its own knowledge.

Most people get stuck on the second kind: they give a one-sentence goal and wonder why the result is generic. His rule is simple: if you have a way you like the job done, spell out the steps; if you do not, give a really clear goal. It is not a right-or-wrong choice; it is a question of whether the path is known.

**Note:** think of it as a spectrum. Use an SOP for fixed, repeatable, high-cost-of-error work (reconciliation, release checks, lead routing). Use a goal for exploratory work (a new site, a new content format). The "check" and "delivery" parts of the goal prompt are how you embed the few non-negotiable constraints into an open-ended brief. The video does not spell out this hybrid, but it follows from its seven-part structure.

## Teach Claude who it works for

The second move is context. The common complaint the author hears is that Claude does not know the user's tone, style, or way of writing, so they re-explain themselves every time. Often the cause is that they packed too much into one file.

Claude Code reads a file called `CLAUDE.md` at the start of every session. The author does not turn it into a manual. He strips it down to an index: where my notes live, what my voice is, what my design styles are, which files to read only when needed, and how I communicate (he uses voice-to-text, so Claude should read for meaning rather than literal wording). The actual content lives in separate Markdown files, each covering one part: tone of voice, visual brand guidelines, audience and their language, core offer, personal story.

When Claude writes in his name it grabs the voice file; when it designs something it grabs the design file; when it needs neither, it leaves them alone. The point is not convenience but avoiding irrelevant context: when context bloats, the model drifts or makes things up. An index loads only the relevant slice.

The most important rule in his file is: **notes should point to facts, never copy them.** If the same fact lives in five places, one of them will eventually be out of date; Claude may pick the wrong one and sound completely confident. Keep each fact in one place and point to it from everywhere else.

> **Design principle**: `CLAUDE.md` is an index only; single-topic content lives in separate Markdown files loaded on demand; every fact has one home and everywhere else points to it. This avoids irrelevant context (as context bloats, the model drifts or invents) and keeps consistency: change one place and every reference follows. It is not a token-saving trick but "single source of truth plus lazy loading".

**Note:** this is a classic single-source-of-truth plus lazy-loading structure. It buys consistency and maintainability as well as token savings: change one place and every reference follows; you do not re-introduce yourself every session. The video calls it a "Claude knows me card"; structurally it is a personal profile written for an agent.

## Plan before you build

Claude Code has a plan mode. Turn it on and Claude lays out what it is going to do and waits for approval instead of jumping straight in. The author uses it for any task with three or more steps.

The interesting part is the quote he brings in: Boris Cherny, who created Claude Code, has said you do not really need plan mode anymore because the models are good enough to plan on their own, or you can simply ask for a plan. The author agrees about Claude but still recommends plan mode for newcomers: you get to see the implementation plan before it starts building. His conclusion: **plan mode is for the human, not for Claude.** (The transcript renders his name as "Boris Trenny"; the public spelling is Boris Cherny.)

If you would rather skip the mode, type "make a plan first" and you get most of the benefit.

> **Key trade-off**: Plan mode is for the human, not for Claude. It spends one wait-and-approve cycle to get a plan that takes ten to twenty minutes to make and refine, and avoids hours or days of rework and a pile of parts that do not fit when people build without planning; the plan is also a cheaply reviewable intermediate artifact. For small, reversible tasks you already understand, skip it.

People who skip planning often try to build the whole thing in one shot, then wonder why it does not work. Planning first and breaking the work into smaller sections gives better results and saves tokens, because you are not re-checking the whole system on every message. He gives the example of a performance-marketing platform for a large financial company: many moving pieces, stakeholders and departments. Planning saved a massive headache; the team could see the whole product before building anything and then build it one piece at a time. Without a plan they would have ended up with separate parts that did not fit and a lot of bloated, repetitive code. Planning is quick, ten to twenty minutes to make and refine; building without a plan can take hours or days because the details were never thought through.

**Note:** the underrated benefit is that a plan is a reviewable intermediate artifact. Reviewing a page of natural-language plan is much cheaper than reviewing hundreds of lines of code, and changing a wrong plan is cheaper too. "Saves tokens" is really saving the cost of iterating in the wrong direction.

## The seven parts of a good goal prompt

After planning comes the brief. The author says this is where most people get stuck: the task is too big, or they expect one prompt to produce the finished thing. His fix is a fixed structure he calls a goal prompt, with seven parts:

> **Prompt template: The seven parts of a good goal prompt**
>
> | Part | What to write | How the video puts it |
> | --- | --- | --- |
> | 1. What and why | The real thing you need, and the real number | "the real thing you need and the real number" |
> | 2. Quality bar | What excellent looks like, in vivid words | "what excellent actually looks like described in really vivid words" |
> | 3. Tools | Name the tools that already exist, then ask Claude to find more | "name the tools that already exist and then tell Claude to go find more" |
> | 4. Creative freedom | Let it change the plan and make choices | "Claude is allowed to change the plan and Claude gets to make the choices" |
> | 5. Self-check | Go back over the work at least three times | "goes back over what it made at least three times" |
> | 6. Delivery | Where the finished thing goes and what link or file comes back | "where the finished thing goes and what link or file comes back to you" |
> | 7. Restate + autonomy | One sentence restating the goal, then: work autonomously until done | "Work completely autonomously and do not ask me for anything until you're all done." |

All seven have one purpose: **get out of the model's way.** Once the goal, quality bar, available tools, room to change the plan, verification, and delivery are stated, it does not have to keep guessing your preferences mid-task.

The author turned this into a skill. You ramble to it for five to fifteen minutes about what you have, where you want to go, and any ideas; Claude organizes it into the seven parts. He demos the difference on the same job: "Make me a website all about the wonders of milk." The one-line version works but is generic. The second version starts with a beautiful reference site and "this is what I want it to look like," and the goal skill turns the ramble into a full goal prompt. Same idea, same Claude, only the briefing changed.

**Note:** this is a qualitative demo, not a controlled experiment. It shows that more information changes the output; it does not estimate an average improvement from seven-part prompts. The seventh part ("work completely autonomously, do not ask me anything") fits tasks with clear boundaries and reversible actions. If the task sends email, changes production data, or spends money, keep irreversible actions outside the autonomous scope. The video does not discuss this risk; it is a necessary limit in use.

## Turn a successful workflow into a skill

When a job repeats and you do it the same way every time, it is a candidate for a skill. The author's test: if you would explain it to a new colleague the same way every time, it probably should be a skill.

Claude Code ships with a skill called skill creator that writes it for you: it handles the folder, the file, and the wording at the top. The author says the point is not learning to write a skill but learning to describe a job well enough that someone else could do it.

Besides skill creator, he gives two more ways, and says the second is better.

**First: describe it up front.** Tell Claude three things:

1. What the job is and when you would want it done. The "when" goes at the top of the skill; that is how Claude knows to use it at the right moment. Many people skip it, and the skill works but Claude never uses it because it does not know when to.
2. Walk through how you actually do the job, in your order, including the step you always forget and have to go back for. That step often becomes the most important line in the skill. His example is grabbing a YouTube transcript: Claude will look for weird APIs or third-party tools; a free tool called `yt-dlp` grabs transcripts reliably, so naming it in the skill sends Claude straight there and works the first time, without wasting time or tokens on guesses.
3. Say what the finished thing should look like.

**Second: distill it afterward.** You spend an hour with Claude working something out until it finally comes out right. Do not close the chat. Tell it to turn what you just did into a skill. The author prefers this because the process is already proven, and Claude watched you do it and fix it; you do not have to remember every step yourself.

Two practical details: a skill must be a folder with a file called `skill.md` inside; a loose file will not be read. After creating a skill, start a new session or restart the app, then type a slash and the skill appears in the list as your own command.

> **Design pattern**: Prefer distilling afterward over describing up front — replay the conversation that just worked and say "turn what you just did into a skill." The process is already proven in a real conversation, you do not have to reconstruct it from memory (and miss the step you always forget), and Claude watched how you did it and fixed it. Either way, a skill must state three things: "when to use it" at the top, the steps in your real order, and what done looks like; skip the "when" and the skill works but never gets called.

His example is a content-engine skill: for every YouTube video it creates a LinkedIn post and an image; the post has to exist before it can wire up his lead shark automation, which DMs a free guide to anyone who responds; it also creates a guide on the Claude Code Club website and publishes to a few other places. Done by hand, that is an hour or two. Now one slash command runs it in the background in about ten minutes.

**Note:** this example depends on the author's accounts, website and automation tools, so it is not reproducible as-is. It shows that a skill can chain several tools, not that any content distribution takes ten minutes. The video writes the file as `skill.md`; versions may differ on filename case and directory location, so check the docs for the version you use.

## Refine: get a version you can look at

The last move is iteration. People often do not know what they really want until they see the thing in front of them, so get a basic version first and then improve it with feedback, the way you would with a person.

He suggests asking, in order: What is working? What could be better? What do you not like? What is missing? How would someone actually use this? What end result do you really want?

Video editing is his running example. Many people try to get it in one prompt: cut the mistakes, add motion graphics and sound effects, do the design. But Claude does not know which moments you consider mistakes, or what design you want, so the result is low quality or generic. His advice: define what good looks like and give references of a finished, polished product; then break the work into smaller steps and do one piece at a time — get the script right, then the design, then the storyboard, then the animation from the storyboard. Every time you figure something out, update the skill; the next run already knows.

He spent fifteen years doing creative work for big brands and says good creative work has always been made this way: a clear brief, a first version, notes, another pass. The difference with Claude is that every note can go back into the skill, so you only have to give it once.

At the end, he applies the method to his own editing: he split the work into six jobs, saved them in a skill, and Claude edited an entire video without him touching a timeline. The six jobs are covered in a separate video; what matters here is the split, not the specific six steps.

**Note:** this is where the compounding happens. Context files teach Claude who you are; the goal prompt makes this task clear; the skill saves the next explanation; iteration is the mechanism that keeps making the next run better. The precondition is that you actually write the feedback back, rather than repeating it in every conversation.

## The hard part: three choices

Pulled together, the video's judgments make a decision table:

> **Design principle: Decision table for the three choices**
>
> | Situation | Choice | Why |
> | --- | --- | --- |
> | Fixed path, clear steps, high cost of error | SOP with every step and branch | Do not leave a known procedure to guesswork |
> | You know the result but not the path | End goal with a quality bar and delivery spec | Give room to explore, constrain it with checks and delivery |
> | Three or more steps, or you want to review direction | Plan mode | Review the plan before code; plans are cheaper to change |
> | You want a plan without switching modes | Type "make a plan first" | Most of the benefit, one less mode |
> | Small, reversible task you already understand | Skipping the plan is fine | The plan costs more than it saves |
> | Repeated work you can describe | Describe it as a skill up front | Bottle the stable process |
> | You just got a job right in a conversation | Have Claude distill it into a skill | The process is proven and Claude saw it |
> | Work too big for one pass | Split it, ship a version you can inspect | See it early, avoid piling code in the wrong direction |

This table is not in the video; it collects judgments scattered across the talk. The thresholds (such as "three or more steps") are the author's experience, not hard rules.

> **Pitfall: Operational traps and limits**
>
> - **Using Claude Code as a chat box.** A one-sentence goal buys one-sentence depth. The point is not a magic prompt but the pipeline: context, plan, goal, skill.
> - **Packing everything into `CLAUDE.md`.** A longer file dilutes the important parts and carries stale information. Use an index plus single-topic files, and let Claude load only the relevant slice.
> - **Copying facts instead of pointing to them.** Duplicated facts drift; Claude will confidently use the stale one.
> - **Skipping the plan on multi-step work.** You get parts that do not fit. Ten to twenty minutes of planning can save hours of rework.
> - **A skill with no "when".** It may work, but Claude will never call it.
> - **A loose skill file.** It needs a folder with `skill.md`; after creating it, start a new session or restart before the slash command appears.
> - **Treating the author's speed numbers as promises.** "An hour or two becomes one command" and "ten minutes for the content engine" are observations from his own workflow, not a controlled comparison, and they do not transfer automatically to your tasks, accounts, or toolchain.
> - **Taking "Claude doesn't know what a mistake is" literally.** A more accurate reading: it lacks your editorial judgment and taste. It can detect some errors, but it does not know which kind of "mistake" you mean, which is why you give references, standards, and smaller steps.
> - **Turning on full autonomy for irreversible actions.** "Do not ask me until you're done" fits bounded tasks. Keep human confirmation for sending messages, changing production data, or spending money.
> - **Ignoring version and licensing differences.** The video was recorded in November 2026; entry points, plan mode, and skill conventions can change. The paid community and free goal skill are the author's offerings under his terms, not requirements for this workflow.

> **Appendix: Reproducibility checklist (eight steps)**
>
> To apply the method to a real task:
>
> 1. **Set up context.** Make sure `CLAUDE.md` is only an index; split voice, audience, brand, and personal story into single-topic files; check that each fact has one home.
> 2. **Pick the instruction type.** Write an SOP if the path is known; write a goal if only the result is known.
> 3. **Plan first.** For three or more steps, turn on plan mode or type "make a plan first"; review the assumptions and scope in the plan.
> 4. **Write the seven-part goal.** What and why, quality bar, tools, creative freedom, self-check, delivery, restated goal and autonomy boundary.
> 5. **Run version one.** Check that it found the right files and tools; ask for evidence of checks, not a verbal "done."
> 6. **Give notes.** What works, what could be better, what is missing, how people will use it; split big work further.
> 7. **Make it a skill.** After it works, have Claude write the process into a skill; add the "when," the real steps, and the definition of done; test the slash command in a new session.
> 8. **Write feedback back.** Update the skill with each iteration; next time start from the skill instead of from zero.

## Understanding check

**1. When should you use an SOP, and when an end goal? Which one is the contact-form example?**

> **Reference answer**: Use an SOP when the path is fixed and the steps and branches can be written down in advance. Use an end goal when you know the result but not the path. The contact form is an SOP: capture the contact, add it to the CRM, branch on qualifying answers, send different emails. The test is not task size but whether you have a way you want it done.

**2. Why does the author reduce `CLAUDE.md` to an index instead of putting everything in it?**

> **Reference answer**: Because `CLAUDE.md` is read every session. The fuller it is, the more irrelevant or stale information it carries, and the more the model drifts or invents. The index says where each kind of information lives; the content sits in single-topic files loaded on demand. Combined with "one fact, one place," it prevents several copies from drifting and Claude confidently using the wrong one.

**3. What does "plan mode is for the human, not for Claude" mean? If models can plan, why use it?**

> **Reference answer**: It means the main value is letting the human see and approve the plan before building, not compensating for a model that cannot plan. The author agrees with Boris Cherny that current models can plan on their own, or you can ask for a plan. Newcomers still benefit from seeing the implementation plan, because changing a natural-language plan is cheaper than changing hundreds of lines of code. If you do not want the mode, "make a plan first" gets most of the benefit.

**4. In the seven-part goal prompt, which parts mainly prevent generic output, and which mainly prevent the model from stopping to ask?**

> **Reference answer**: The quality bar (2), tools (3), and creative freedom (4) prevent generic output: you describe excellence, name usable tools, and allow it to change the plan. Self-check (5), delivery (6), and the restated goal plus autonomy line (7) reduce back-and-forth: verification, destination, and "do not ask until done" are all specified. Part 1 (what and why) is the shared premise for both.

**5. Why does the author consider "distill the conversation you just finished" more reliable than "describe the job up front"?**

> **Reference answer**: Because the process has already been proven in a real conversation, and Claude watched you do it and fix it. You do not have to reconstruct every step from memory, which people are bad at. Describing it up front depends on your account being complete and tends to miss the step you always forget. Either way, the skill needs a "when," the real steps, and a definition of done, or it may work but never get called.

**6. Which claims in the video should not be generalized?**

> **Reference answer**: At least three kinds. The speed numbers ("an hour or two becomes one command," "ten minutes for the content engine") are observations from the author's own workflow, not a controlled experiment. "Most people" is an observation from his community, not statistics. And the Boris Cherny remark about plan mode is reported by the video, not his full argument. In addition, entry points, skill filenames, and plan mode behavior can change between versions, and the paid community and free skill have their own licensing terms.
