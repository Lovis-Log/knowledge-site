---
slug: 04-ai-mobile-apps
title: "Building iOS and Android Apps with AI: Expo, Cloud Simulators, and Agents That Test Themselves"
summary: "Follow Codesistency in building a travel planner with Expo, running it on cloud devices, and testing flows with a coding agent and QA Swarm."
updatedAt: 2026-12-05
content_type: technical-tutorial
categories: [ai-era]
tags: [ai-coding, expo, react-native, simulator, testing]
sources:
  - kind: video
    title: "How to Build iOS & Android Apps with AI (Full Tutorial)"
    url: "https://www.youtube.com/watch?v=MPQ9EkOZfmA"
    author: "Codesistency"
    publishedAt: 2026-11-18
---

## What this walkthrough is about

With a website, the agent writes code and you refresh the browser to check it. A mobile app has a layer in between: the code has to run inside a phone operating system, and that system lives either in a simulator or on a real device. That layer used to be the hard wall — the iOS simulator ships with Xcode, and Xcode runs only on macOS.

This tutorial moves the wall aside. Write one React Native + Expo codebase shared by iOS and Android; run the simulator in Expo's cloud instead of on your machine, and reach it through a browser; then hand the simulator to an AI agent so it can tap buttons, take screenshots, and write the report itself.

The demo is a travel planner the author calls Pocket Trip: create a trip, add activities, tick them off, store everything locally. The feature set is deliberately small, because the workflow is the subject.

Three terms get mixed up constantly, and every later step depends on them:

| Term | What it actually is | Its role here |
| --- | --- | --- |
| Simulator / emulator | A virtual phone OS running a real compiled build | Looking at screens and tapping during development |
| The browser URL | An entry point to a cloud simulator; the picture is streamed from elsewhere | You watch and tap from your machine |
| Real device and stores | A physical phone, plus signing and store review | Out of scope; the author only mentions his own shipped app |

![Placement map: VS Code and Metro on the local machine feed an Expo cloud iOS and Android simulator, an agent drives the simulator through skills, and a QA swarm gives each agent its own simulator; App Store and Play Store sit in a dashed box outside the chain](/images/ai-mobile-apps-workflow.svg)

*Figure: where the code, the dev server, the cloud simulators and the stores sit; this tutorial covers the two links on the left, and the dashed box needs separate work.*

The boundary in one sentence: **the tutorial verifies whether the app works, not whether it can ship.** The author mentions early that he published an app to the App Store in 14 days with this same stack, but the demo stops at development and testing.

## Timeline

| Time | Topic |
| --- | --- |
| 00:00 | Project preview: one codebase on iOS and Android, simulators in the cloud |
| 02:11 | Environment: Node.js, VS Code, the Claude extension, an Expo account and EAS CLI |
| 05:42 | Building begins: generate the Expo project, install skills, run it in a cloud simulator |

## Why the "where does it run" problem comes first

Building a real mobile app has three barriers, and each step of the tutorial removes one.

The first is **two codebases**. Native iOS means Swift, native Android means Kotlin, and both the UI and the logic get written twice. Expo is built on React Native, so you write TypeScript once and both platforms compile it — that is the first reason to pick it, and it is what "one codebase" actually means here: not automatic translation, but genuinely one set of source files.

The second is **simulators tied to a platform**. The iOS simulator is part of Xcode, and only macOS can install Xcode; a Windows user who wanted to see their own UI had to borrow a Mac or fall back to a real phone. Expo Simulators moves the simulator onto Expo's cloud infrastructure, and your machine only displays the picture and forwards taps, so Windows can open an iPhone too.

The third is **the AI cannot see the result**. With a website the agent can open a browser and check its own work; a mobile app shows nothing until a simulator is open. Once the simulator is reachable by URL, it also becomes reachable by an agent through tooling — that is the technical precondition for "let the AI test it", not a bonus feature.

The video discusses pricing at the time of recording. You can create an Expo account for free. Cloud simulator access and concurrency depend on the plan. [Expo Simulators usage and billing](https://docs.expo.dev/eas/simulators/reference/usage-and-billing/)

## Step 1: Connect your machine and your account

Node.js is required. Reopen the terminal afterwards and confirm:

```bash
node -v
```

VS Code and a specific AI tool are optional. The author uses VS Code with the Claude extension: install it, summon the panel from an empty area, sign in once, then pick a model and chat. Codex or Cursor work the same way; only the commands differ.

Then the two mobile-specific pieces: an Expo account (free, at expo.dev) and EAS CLI:

```bash
npm install -g eas-cli
eas login
eas whoami
```

`eas whoami` prints your account name, which proves the local CLI and the cloud account are connected. Every cloud operation later — creating the project, checking simulator access, running test workflows — sits on this link; if it is wrong, later steps fail in unrelated-looking ways.

## Step 2: Ask for a plan before you ask for code

The author's fixed opening is describe first, build second: what the product is, which stack, which features, that it must run on both iOS and Android, and finally "do not implement anything yet, just give me a beginner-friendly development plan".

The value is not politeness, it is **surfacing the guesses early**. Once the AI starts writing code, every detail you did not state gets filled in by its own assumptions, and those assumptions harden into the structure. With a plan first, you can reject a wrong direction while it is still a few dozen lines of text; the fix is deleting a paragraph.

The author asks for a plan in a regular chat. Read it, revise any misunderstood requirements, and generate the project from an official template that fits the current Expo SDK.

## Step 3: Generate the project and install Expo's skills

```bash
npx create-expo-app@latest
```

When it asks for an app name, enter `.` to generate into the current directory instead of nesting another folder. What you get is a minimal app that starts.

Next, install the skills Expo provides for AI agents. These are not template code but instructions written for the agent: how an Expo project builds, how simulators start, how to operate a running app. You copy the install command for your agent from the official "Expo skills for AI agents" page and paste it into the terminal.

**Why does this deserve its own step?** Without the skills, the agent guesses commands and APIs from stale training data, takes detours around Expo-specific workflows, and may invent its own procedure. With them, it reads documentation written for agents and takes the intended path. The later "let the agent test it in the simulator" step rests on one of these skills.

Then attach the project to your account:

```bash
eas init
```

Pick the account, create or link the project. On success it is written into the project config and the app appears in the Expo dashboard — which is where simulators and repository connections are managed later.

## Step 4: Run the app in a cloud simulator

First check whether your account has access:

```bash
eas simulator:availability --json
```

You need `"available": true` to continue. A false usually means the plan does not include cloud simulators, not that the command is wrong.

The demo uses two terminals. One runs Metro, the development server that bundles the app and delivers updates. The other starts a cloud simulator session and installs the app on an iOS or Android device. The tutorial passes the development server address to the simulator to load the current code. When the remote device needs to reach your machine, follow Expo's instructions to configure a reachable development URL and choose between Expo Go and a development build. A session may queue before it returns a browser preview link. [Start a cloud simulator](https://docs.expo.dev/eas/simulators/get-started/) · [Install an app](https://docs.expo.dev/eas/simulators/how-to/install-your-app/)

Open that URL in a browser and you have an iPhone in the cloud: tappable, scrollable, status bar included. The point to hold on to is that **the picture lives on Expo's machine, not yours**; the browser is only a window.

Hot reload is the most vivid part of this step: the author asks the agent to replace the home screen with a to-do list, and for the tens of seconds while files are being deleted and rewritten the screen errors out or goes blank, then recovers on its own with no manual refresh. That is not a failure, it is the dev server pushing new code — when a red screen appears mid-edit, wait for the agent to finish before diagnosing.

## Step 5: UI in one pass, functionality in the next

The author splits implementation into two requests with his own check in between.

The first pass is UI only: a smoke test ("delete what is there, make it a simple to-do list") to confirm edits really reach the simulator; then the full UI from the plan; then a separate "improve the UI" prompt with specifics. The output is a trip list, an activity list, checkboxes and delete — all on fake data.

The second pass is functionality: "implement the main features ... make sure everything works, check all the flows, fix any issues", with reasoning effort raised to high. Afterwards the author walks it manually: create a trip, add an activity, tick it, untick it, delete it, close and reopen — the data is still there, so local persistence works.

The reason to split is the same as on the web: the UI pass aims to see every screen, and fake data fills them instantly; the functionality pass swaps the data source. Do both at once and a storage bug first shows up as "the UI is wrong", which blurs the feedback.

## Step 6: Let the agent do the tapping

A human can test an app with a handful of screens. At dozens of screens, with sign-in and payments, tapping through stops being feasible. A cloud simulator gives the agent hands: it opens the app, taps buttons, changes screens, takes screenshots.

The prompt has to do three things:

1. Name the official Expo EAS simulator skill and link its documentation, so the agent follows the documented procedure instead of improvising;
2. Give executable test steps, concrete enough to be "create a trip called Tokyo Adventure, add an activity, tick it, delete it";
3. Ask for screenshots at the important steps and a report backed by evidence.

In the recorded run the agent narrates on the left while actually tapping in the simulator on the right, and reports that every step passed. The more instructive part is the closing line: it states on its own that it **only tested on iOS** and can run Android if asked.

That line is why you read the report. **"Passed" holds for the platform and the paths that were actually exercised**, not for the app as a whole. A report that states its coverage tells you what is still unverified.

Running Android needs no new prompt — swap iOS for Android in the same text and run it again. The Expo dashboard then lists a second, Android simulator, and the two can sit side by side.

## Step 7: QA swarm — several agents testing in parallel

One agent testing every screen in sequence gets slow as screens multiply. Expo's QA swarm changes the split: instead of one agent covering everything, several agents each get their own cloud simulator and one feature area, and run at the same time.

Its prerequisites are stricter than the single-agent case, and the author's demo failed twice before it ran:

1. The code must be on GitHub. The workflow reads code from the repository; if it is not pushed, the cloud has no version to test.
2. The Expo project must be connected to that repository. Authorise GitHub in the dashboard and pick the repo.
3. Two environment variables must be added: an Expo access token (generated under settings → access tokens) and a Claude Code OAuth token (obtained with a setup-token command). Use the variable names the docs specify; do not invent your own.

Start the workflow by following the [Expo QA Swarm guide](https://docs.expo.dev/agentic-workflows/qa-swarm/) and check the logs and verdict for each flow in the console. A simulator can retain screenshots or recordings as evidence.

The author's run took close to 30 minutes. Failures along the way are normal — a missing app ID, an unconnected repository, a variable that did not take effect — and they belong to the loop of "paste the log back to the agent, let it fix, run again", not to hand-editing the workflow file.

## Step 8: The two things beyond the app itself

Once the app runs, two things still separate it from something other people can use: a site that explains it, and a set of legal pages.

The author opens a new session and asks for Next.js with Tailwind under a `landing-page/` directory, containing the landing page, a privacy policy, and terms of service. To run it:

```bash
cd landing-page
npm run dev
```

Then localhost:3000 shows the page. The app screenshots on it were taken from the simulator.

Read the legal pages yourself: company name, contact details, pricing — the placeholders are things the AI cannot know and must be replaced with real information. The template saves you layout and clause structure, not responsibility.

## Boundaries: what the simulator proves and what it does not

Placed on the scale of shipping, the chain covers a clear interval:

| Question | This workflow answers it | Still needs separate verification |
| --- | --- | --- |
| Does the layout break at iPhone sizes? | Yes — the cloud simulator is real device size | Older models, notch and Dynamic Island differences |
| Does the logic hold? | Yes — the agent can repeat a path | Weak networks, denied permissions, backgrounding |
| Is Android consistent? | Yes — rerun with the platform swapped | Vendor ROMs, low-end device performance |
| Can it ship? | No | Signing, store assets, review, privacy disclosures |

A simulator runs virtual hardware: camera, sensors, real touch feel and performance are not in it, and the store side adds accounts, certificates and review rules. Treating the end of this tutorial as "released" underestimates the second half.

Keep two kinds of tooling apart as well. A local simulator (Xcode Simulator on a Mac, the emulator in Android Studio) runs on your own machine: fast, free, platform-bound. Expo's cloud simulator is a remote machine: cross-platform, shareable, handable to an agent, at the cost of a subscription and network latency.

## Common pitfalls

- **availability is false**: check the plan before doubting the command.
- **The session keeps queueing**: concurrency slots are full — wait, or open fewer sessions.
- **Only iOS was tested**: one pass is not both platforms; rerun with the other.
- **QA swarm cannot find the app or the repo**: the order is push the code, connect GitHub in the project, then add the variables; reversing it reproduces the same error.
- **Errors during a rewrite**: files are being deleted and rewritten; wait for the agent to stop.
- **Mistaking the browser for a preview**: that is a remote picture; nothing is installed locally and there is no local address.
- **The landing page will not start**: it lives in `landing-page/`, so `npm run dev` has to run there.

## Reproducible checks

1. `node -v` prints a version and `eas whoami` prints the account.
2. `eas simulator:availability --json` returns `available: true`.
3. The cloud simulator opens in the browser and updates when files change.
4. Manually: create a trip → add an activity → tick it → delete it → reopen, and the data is still there.
5. The agent's report names the platform, the steps taken, and where the screenshots are.
6. Rerun on Android and the behaviour matches.
7. `landing-page/` starts with `npm run dev` and the legal placeholders are replaced.

## Check your understanding

**1. Why can Windows run an iOS simulator here, and how does that differ from a web app?**

Reference answer: the simulator runs on Expo's cloud machines, and the local machine only receives the picture and sends taps through the browser, so no macOS or Xcode is involved. What runs is still a real iOS build on a real iOS system, merely displayed remotely, so device behaviour matches. A web app is a different codebase running in a browser and says nothing about how a native build behaves on a phone.

**2. Why ask for a plan first, and say explicitly "do not implement yet"?**

Reference answer: once the AI starts writing code, every unstated detail is filled in by its assumptions and hardens into the directory structure, where changing it is expensive. With a plan, a wrong direction is visible while it is still a few dozen lines of text and the fix is deleting a paragraph. This is what the author means by "the AI will guess every single thing, and you will not be happy with the result".

**3. What do Expo's skills solve, and what happens without them?**

Reference answer: they install Expo's agent-facing documentation into the project so the agent follows the recommended commands and flow — builds, starting simulators, operating a running app. Without them the agent guesses from stale training data, takes detours around Expo-specific workflows, and may invent its own procedure; the later "agent tests the app itself" step would have nothing to rely on.

**4. If the agent reports "everything passed", what is proven and what is not?**

Reference answer: that the specific paths it walked behaved correctly on that platform in that simulator, with screenshots as evidence. Nothing about other platforms, other paths, weak networks or denied permissions, and nothing about shipping. The author's own report noted it had tested only iOS — that line is the coverage statement, and it is the first thing to read.

**5. Why does QA swarm require a GitHub repository first?**

Reference answer: the workflow executes in Expo's cloud and pulls code from the repository, not from your local disk. Without a push, the cloud sees an old version or an empty project and the workflow fails with errors such as a missing app. The repository existing, the project being connected to it, and the environment variables being present are all required.

**6. Why does starting a cloud simulator take two terminals?**

Reference answer: one starts the Metro dev server, which bundles, hot-reloads and prints the app address; the other starts the simulator session from the docs, with that address substituted in, and requests a cloud simulator plus the browser URL. Both are long-running processes, so sharing one terminal would block each other's output and prevent editing code while the session stays alive.
