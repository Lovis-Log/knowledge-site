---
slug: 04-ai-mobile-apps
title: "Building iOS and Android Apps with AI: Planning, Cloud Simulators, and Agent Testing"
summary: "Build a travel planner with Expo and Claude Code, run it in a cloud simulator, and verify iOS interactions with screenshots, logs, and reports."
updatedAt: 2026-12-26
content_type: technical-tutorial
categories: [ai-era]
tags: [ai-coding, mobile-app, expo, react-native, testing]
sources:
  - kind: video
    title: "How to Build iOS & Android Apps with AI (Full Tutorial)"
    url: "https://www.youtube.com/watch?v=MPQ9EkOZfmA"
    author: "Codesistency"
    publishedAt: "2026-11-18"
---

## What this walkthrough covers

The tutorial follows Pocket Trip, a travel planner that stores trips, activities, and completion status locally. Expo gives the two platforms a shared React Native codebase. The cloud workflow shown in the video lets a Windows user open an iOS simulator in a browser.

The author uses Claude Code in VS Code to edit files, run commands, and drive the simulator. He starts with a plan, implements the interface and its behaviour in separate passes, and checks the result in the simulator after each pass.

## Timeline

| Time | Topic |
| --- | --- |
| 0:00 | Project preview: what Pocket Trip ends up as, and the through-line of an agent driving a cloud simulator on its own |
| 2:11 | Environment: Node.js, VS Code, installing and signing in to the agent; what Expo is and why Windows needs a cloud iOS simulator |
| 5:42 | Building: the plan, `create-expo-app`, the Expo account and EAS CLI, cloud iOS and Android simulators, incremental implementation, QA swarm, landing page |

The video description marks these three chapters. The build chapter contains the remaining demonstrations.

## Development and testing workflow

![Six stages from planning and scaffolding through cloud execution, implementation, agent testing, and a landing page. A dashed arrow returns from testing to implementation.](/images/ai-mobile-apps-workflow.svg)

*Stage 3 runs in the cloud. A failure at stage 5 sends the project back to stage 4, and stage 6 uses its own folder. The key shows the platforms covered in the demonstration.*

## Cloud simulators and test coverage

The iOS screen the author opens is genuinely interactive: he taps it, it responds, screenshots come out. But it is **not on his computer**. He says so directly — the simulator runs on Expo's cloud infrastructure and the browser is only a window into that session. So three separate things are in play:

- **Code** — local, editable by the agent.
- **Runtime** — a simulator session in the cloud, viewed through the browser.
- **Physical device** — the user's phone, never touched in this tutorial.

> **Architecture comparison: What a cloud simulator versus a physical device can prove**
>
> | Dimension | Cloud simulator | Physical device |
> | --- | --- | --- |
> | Where it runs | Expo's cloud, allocated per session | The user's own hardware |
> | How you reach it | A browser view, operable by an agent | A build installed on the device |
> | What it can prove | The app launches, renders, and its interactions complete | Installation, permissions, performance, feel, OS-version compatibility |
> | Covered here | Yes, with screenshots and a report | No |

That yields a precise pair of claims:

> **Key takeaway: What this run can and cannot claim**
>
> - Supportable: **under the SDK 58 and default template of the recording, this app launches in an iOS cloud simulator and the listed actions complete as described.**
> - Not supportable: **the app passes on both iOS and Android.** The agent's first report covers iOS only and offers to repeat the run on Android; the author does not take it up. Android is only started, far enough to see the app on screen.
> - Even less supportable: **it is ready to ship.** Signing, store listings, review, and privacy disclosures are all outside the scope; the tutorial ends with a landing page and legal pages.
>
> A conclusion must state platform, SDK version, build type and evidence form together; the scope of those three decides how strong the conclusion is.

> **Pitfall: Cloud simulator testing was a paid capability at recording time.** The author says cloud simulators were, at recording time, available only on paid plans; he mentions a $19/month tier as sufficient and says he is on a higher one, while also saying the free plan is fine for demo projects. Read together: writing code and demoing can be free, but **letting an agent test inside a cloud simulator had a paywall when this was recorded**. His spoken tier prices do not quite agree with each other, so treat them as an order of magnitude, check the pricing page of the day, and do not record them as a lasting fact.

## Environment and scaffold

### Get the toolchain and the agent in place

Node.js is required — download it from the official site and keep every default option. VS Code is optional, but following along is easier with it. Then create an empty folder on the desktop (his is called Pocket Trip) and drag it into the editor.

The agent lives in the editor: search the extensions for Claude, install it, open the panel, sign in once, pick a model, and send "hi". A reply means the link works.

### Ask for a plan before any code

This is the step the author keeps returning to: do not open with "build me an app". The AI will guess everything you did not say, and the result is usually not what you wanted.

> **Design principle**: Ask for the plan before any code. The plan pins down the stack, the feature list and the platform range so every later pass has something to check against; and the plan itself needs a human read — follow up and request revisions instead of skipping the read-through to save time.

His approach is to describe the project and then explicitly ask for a plan with no implementation. The description has four parts:

> **Prompt template: The four parts of the planning request**
>
> ```text
> What: a polished travel-planner mobile app called Pocket Trip
> Stack: Expo with TypeScript, Expo Router for navigation
> Features: (create a trip, add activities, check them off, save locally — listed one by one)
> Platforms: iOS and Android
> Constraint: do not write any code yet; give me a beginner-friendly development plan
> ```

When the plan arrives, **read it**. If something is off, follow up and have it revised. In the video the author pretends to be satisfied in order to save time, but he states clearly that on a real project this read-through is mandatory.

### Scaffold with the official command

With the plan agreed, create the project:

```bash
npx create-expo-app@latest .
```

The trailing dot is the important part: it means "use this folder", so no nested directory is created and no app name is asked for. Default template, latest SDK — SDK 58 at the time of recording.

Seconds later there is a running sample app. It is still just a template, but it is the base every later change sits on.

### Install Expo skills for the agent

Expo publishes a set of skills for AI agents (the docs page is titled Expo skills for AI agents); you install them by running the command that page gives you inside the project. In the video the command reports that the machine already has them, which is consistent with the author having installed them off camera; a first install writes them normally.

Why bother: without them the agent guesses how to build, how to start a simulator, and how to interact with the running app, using whatever it remembers from training. With them it reads Expo's current recommended procedure, including a skill dedicated to driving the simulator. That is why the testing prompt later opens with "use the official Expo EAS simulator skill".

### Bind the account and the project

Cloud simulators belong to an account, so you need an Expo account (free, at expo.dev). Then install the EAS CLI, sign in, and link the local project to a project in the account:

```bash
npm install -g eas-cli
eas login
eas whoami
eas init
```

`whoami` only confirms which account you are signed into, so you do not link to the wrong one. `eas init` registers the project and creates the association — **this is not cosmetic**. Simulator sessions and workflow runs later both use that association to find the project; without it you get "could not find the app ID" errors.

### Confirm the simulator is actually available

Before anything else, ask whether you have permission:

```bash
eas simulator:availability --json
```

An `available: true` in the response is the first hard piece of evidence in the whole process: not "it should work", but a value the API returned.

Then start a session following the "Works with Expo Go" section of the Expo simulator docs. There is a real stumble here: copying the documented command straight in produced an error on the first attempt. The author's response was not to read a stack trace but to open a second terminal, substitute the Metro option into the part of the command that is meant to be swapped, and run it again — and the session came up. In other words the command contains a slot you fill per situation, and the error did not mean the environment was broken.

The session first shows queued, waiting for cloud concurrency. Once allocated, the terminal prints a link; opening it in a browser gives you an iOS simulator.

## Implementing one layer at a time

With the scaffold running, the author does not ask for "the complete app". He moves in three passes, each touching one layer:

> **Design pattern: One layer per pass**
>
> 1. **Replace the UI only, no functionality.** The first instruction is to delete what is there and leave a simple to-do list. The point is not the list; it is to check the loop "edit a file, the simulator changes". He watches as the app briefly breaks while the agent deletes files, then recovers when the pass finishes — and the simulator updates without a page reload.
> 2. **Build the real interface.** Following the plan's UI section, the agent produces trip list, new trip, and activity screens. This version has content running under the status bar. He does not fix it on the spot, because fixing it requires seeing the layout, and that is exactly what the simulator-driving agent is for.
> 3. **Add functionality only.** The prompt lists the features to implement and adds "make sure everything works, check it yourself, fix any issues". He drops reasoning effort from extra high to high, reasoning that the scale does not need more and time matters.

The result of that third pass is checkable: the placeholder data is gone, and you can now create a trip, add an activity, check it, uncheck it, and delete it, with everything persisted locally. He then clicks through it himself — a test trip, an activity, check, uncheck, delete. That is human acceptance, and it is not the same thing as the agent's run later; neither replaces the other.

All three passes share one habit: **the instruction states the boundary of that layer** (UI only, functionality only). When something goes wrong, it is obvious which layer to send it back to.

## Letting the agent verify its own work

Once the app works, comes the most interesting part: the agent operates the simulator instead of a person.

The prompt has a structure worth copying, in four parts:

> **Prompt template: The four parts of the agent testing prompt**
>
> ```text
> Capability: use the official Expo EAS simulator skill
> Reference: follow the steps in this documentation page (link)
> Test: open the app, create a trip named Tokyo Adventure, add an activity
> Evidence: capture screenshots of the important steps, then give me a report with evidence
> ```

The division of labour is visible while it runs: the simulator on one side, the agent narrating each step on the other — launch the app, create the trip, tap the button, add the activity — and taking screenshots as instructed. The author does not touch the simulator at any point.

The outcome is a report saying every test passed. The report also states its own scope: iOS only, with an offer to repeat on Android. The value here is not "passed" but that **the pass arrives with evidence and a scope**: which steps, which platform, where the screenshots are. And if something had failed, that report would be the input to the next round — failures fed back to the agent, the author notes, usually get fixed quickly.

One restraint matters: do not read this as "both platforms are fine". iOS passing is about iOS. The same React Native code probably runs on Android, but "probably" is not evidence.

## QA swarm: regression split across agents

One agent is fine for a small app. The author then scales the scenario: twenty-odd screens, plus authentication, payments, and user profiles, and a single agent clicking end to end becomes slow. That is where another Expo workflow comes in, QA swarm.

The mechanism is plain: not a stronger agent, but **several agents running at once, each with its own cloud simulator and one area to test**, with the results collected at the end.

> **Design pattern: QA swarm — parallel agents, one area each.** Scale test throughput by splitting work horizontally rather than with one stronger agent clicking end to end; the price is that every prerequisite must be in place (folded below) — miss one and the workflow will not start.

It has prerequisites, and missing any one of them stops the run. The video finds them by failing repeatedly, which makes them worth listing:

> **Appendix: The four prerequisites for QA swarm**
>
> 1. **The code has to be on GitHub.** The agents read a repository, not your working directory. The author creates a private repo, first has the agent add the files that should be ignored (`node_modules`, environment files) to the ignore list, then commits and pushes.
> 2. **The project must already be bound with `eas init`.** The first run fails with "could not find the app ID" for exactly this reason.
> 3. **Two environment variables.** One is an Expo access token added in the EAS project settings (generated under settings → access tokens in the Expo dashboard); the other is the agent's own OAuth token, which he adds to the preview environment. That token comes from a command whose name he only recalls as "setup token", which opens a browser authorisation and then prints the token — the exact spelling is not shown, so follow the docs of the day.
> 4. **The GitHub account must be connected to the EAS project.** Without it the workflow exists but cannot run.

Even then there is a detail: after changing configuration you must **commit and push**, otherwise the workflow reads the old code and fails again. That trap appears twice in the video (once for a missing commit, once for a missing connection), and both belong to the same family — configuration only takes effect in a new revision.

Once running, the workflow is visible in the dashboard with line-by-line logs. It finishes after roughly half an hour, all passing. The output is more than a verdict: logs, a report, and a recording per simulator. The author lines several simulators up at the end, two of them still live, so the result can be watched in real time.

> **Pitfall: QA swarm is a functional happy-path test.** It tests **the tutorial's own sample app, driven through normal use — tapping, typing, checking boxes — against expected behaviour**; it is not a security assessment, not adversarial testing, and it does not check performance or data consistency. Reading "all passed" as "safe to launch" goes beyond its scope.

## Delivery material: legal pages and a landing page

After the app works, there is a category of material that must exist and belongs somewhere else: a privacy policy, terms of service, and a landing page that explains the app.

The approach is a new session: have the agent build a site with Next.js and Tailwind in a `landing page/` directory, including both legal documents. Running it is routine:

```bash
cd "landing page"
npm run dev
```

`localhost:3000` shows the page, with simulator screenshots placed in it; it looks clean.

Two things you must supply yourself:

> **Pitfall: Two things you must supply for the landing page and legal pages**
>
> - **Placeholders.** The legal entity name, contact details, and pricing in those documents are things the AI cannot know, so what it generates is placeholder text to be replaced.
> - **It is a separate project.** The landing page has its own dependencies and start command, is not bundled with the mobile app, and changing it does not affect the app.

## Traps

> **Pitfall: Trap cheat-sheet**
>
> | Symptom | Cause | What to do |
> | --- | --- | --- |
> | The documented simulator command errors immediately | Part of the command is a slot to fill per situation (he swaps in the Metro option) | Re-run the substituted version in a second terminal; a session starting means the setup is fine |
> | The session sits at queued | Waiting for cloud concurrency | Wait; it is not hung |
> | The app suddenly breaks while the agent works | Files are mid-delete, so the tree is momentarily incomplete | Look again when the pass finishes |
> | Content runs under the status bar | Layout ignores the safe area | Hand the screenshot to the agent that can drive the simulator |
> | Workflow says it cannot find the app ID | Project not bound, GitHub not connected, or code not pushed | Fix in that order |
> | A report says everything passed | It only ran on iOS | State the platform; do not widen it to both |
> | Budgeting from the quoted price | The $19 and the higher tier are both mentioned, and it is a recording-time policy | Check the current pricing page; do not treat it as permanent |

## Reproducible checks

In order, each with a visible signal rather than a guess:

> **Appendix: Reproducible checks**
>
> - `eas simulator:availability --json` returns `available: true`.
> - A simulator appears in the browser; an edit shows up without a reload.
> - Manual pass: create a trip, add an activity, check, uncheck, delete, reload, and the data is still there.
> - The agent's report shows a screenshot per step and names the platform.
> - The QA swarm workflow logs a success, the report opens, and simulators have recordings.
> - `localhost:3000` serves the landing page, and both legal pages are reachable.
> - The final conclusion names four things: platform, SDK version, simulator versus physical device, and what was not covered.

## Comprehension check

**1. Why does the author insist on a development plan instead of asking for the travel app outright?**

> **Reference answer**: an outright request leaves everything unstated — page structure, where data lives, navigation, whether there is an account — to the AI's guesswork, and the mismatch only surfaces late, when rework is expensive. A plan pins down the stack, the feature list, and the platform range first, so each later pass has something to be checked against. The plan itself still needs a human read: the author skips the read-through to save time in the video, while saying plainly that a real project requires reading it line by line and asking for revisions.

**2. What conclusions does "all tests passed in the cloud simulator" support, and what does it not?**

> **Reference answer**: it supports "under the SDK version and default template of the recording, the app launches in an iOS cloud simulator and the listed actions complete as described, with screenshots and a report to show for it". It does not support "both iOS and Android passed", because the agent says itself that it tested iOS only and Android was merely started far enough to see the app. It does not support "ready to ship" either, since signing, store material, review, and privacy disclosures are untouched. The strength of a conclusion comes from platform, build type, and evidence form together, and all three belong in the sentence.

**3. What problem do Expo skills solve for the agent, and what happens without them?**

> **Reference answer**: the skills package Expo's current recommended procedure — how to build, how to start a simulator, how to interact with the running app — in a form the agent can read, including a skill dedicated to the simulator. Without them the agent works from training data and guesses at commands and APIs, producing things that look plausible but do not run, such as outdated CLI flags or an invented command. With them the prompt can say "use the official Expo EAS simulator skill and follow the documentation", delegating the mechanics of connecting to the simulator to Expo's own instructions.

**4. Why must the code be pushed, the project bound, the tokens set, and GitHub connected before QA swarm can run?**

> **Reference answer**: each requirement supplies a different input the run cannot do without. The agents read a GitHub repository rather than local files, so the code must be on the remote; the workflow uses the association created by `eas init` to find the project, hence the app ID error when it is missing; the two tokens let the workflow call the EAS API and let the agent run in the cloud environment; the GitHub connection ties the workflow to the repository. There is also an implicit condition: configuration changes only reach the workflow in a new revision, so you must commit and push after changing anything.

**5. If the agent can click through the app, why does the author also click through it himself?**

> **Reference answer**: the two check different things. A person judges whether the result is right and usable — content colliding with the status bar, a flow that feels wrong — which needs intent and taste; an agent can only verify that what was described happened. The agent's strength is coverage: with many screens and repetitive steps it walks every path and leaves screenshots and a report. The sane division is for the human to confirm behaviour matches the goal first, then let the agent do broad regression, rather than replacing human acceptance with an agent run.

**6. Which statements in this tutorial are evidence, and which are claims? How do you tell them apart?**

> **Reference answer**: evidence is an observation tied to a condition and a result — the `available: true` response, the simulator appearing in the browser, an edit showing up without a reload, step-by-step screenshots in the agent's report, a workflow log reporting success, simulator recordings. Claims are the author's narration — shipping an app with the same stack in 14 days, the paid tier being sufficient, the free plan being fine for demos. Claims are fair as background but are not verification of this run; mixing the two leaves the reader unable to tell what the conclusion actually covers.
