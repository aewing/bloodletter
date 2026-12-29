# Bloodletter design

Bloodletter helps people learn programming languages and their libraries. Blood is the first language. It is a website that people open and a desktop app that they double-click. Both hold lessons, exercises that Blood's own compiler checks, the manual, a record of what the learner knows, and an AI tutor.

## Rules

1. **The compiler checks the tutor.** Blood is too new for AI models to know well, so a tutor will sometimes be wrong. No exercise reaches a learner until its solution passes and its starting code fails the way it is meant to.
2. **Knowledge needs evidence.** Only finished exercises and later recall raise a level. Code in the learner's repositories proves nothing, because an agent may have written it.
3. **Knowledge can go stale.** When a release changes something a concept depends on, the concept is marked as changed and its exercises run again.
4. **Any AI works.** Nothing depends on one provider.
5. **No terminal.** Everything a learner needs, from installing to connecting an AI, happens in the interface. The app brings its own compiler and never asks for a command.
6. **Local first.** Progress stays on the learner's machine, and lessons work without a connection. Nothing is sent anywhere except to the AI the learner connects.
7. **No secrets through unaudited TLS.** Blood's own TLS is unaudited. Requests that carry an API key are made by the browser engine that shows the interface.

## Shape

One interface, the rules and lessons in Blood, and two ways to run them.

| Part | What it does |
|---|---|
| `bloodletter.core` | Concepts, levels, reviews, exercise rules and what the compiler's answers mean. No files, network or clock. Compiles natively and to WebAssembly. |
| `bloodletter.lessons` | The subjects, concepts and exercises. |
| `bloodletter.study` | What the interface shows and records. Shared by the website and the desktop app. |
| Interface (`web/`) | Svelte, compiled by Blood Runes, with Monaco as the code editor. |
| Website | The interface, `bloodletter.web` and Blood's compiler, all in the page. Static files, no server. |
| Desktop app (`bloodletter.desktop`) | One Blood program: a native window with the system's web view, the compiler beside it, the stored progress, the tools for AI agents, and the learner's own AI programs. |
| `bloodletter.app` | The compiler runner, the store and the MCP server, for the desktop app and the command. |
| `bloodletter.cli` | The command `bloodletter`, which is the program without a window. |
| [`blood-web`](https://github.com/vibesdotdev/blood-web) | Blood's compiler for web pages, as an npm package with its own repository. |
| [`monaco-blood`](https://github.com/aewing/monaco-blood) | Blood support for Monaco, as an npm package with its own repository. |

There is no Electron and no bundled browser. The window uses WebKitGTK on Linux and WKWebView on macOS.

It looks like blood-lang.org: the same fonts, black and red, and capitals for headings. It is dark until someone chooses the light theme. The home page says what the course is. Someone who has solved or read nothing yet sees it first, and everyone else goes straight to their next lesson. Code and signatures are never shown in capitals, because Blood tells capitals and small letters apart. A pass is green, so that it doesn't look like an error.

**Website.** The `blood-web` package is Blood's own compiler as WebAssembly. It runs in a worker, checks against the released standard library and gives the same answers as the native compiler for every exercise. It arrives when the learner opens their first exercise, about 18 MB, and stays on their device, as the rest of the site does, so later visits need no connection. A new version arrives in the background. It is used from the next visit or reload, or at once when the learner chooses Update. Learners' code never leaves the page.

**Desktop app.** The window shows the same interface from a private server inside the program. The server listens on the loopback address only, at a random port, and every address starts with a random key, so other pages and other users can't reach it. Browser storage belongs to a port, so the app keeps drafts, settings and keys in its own private files.

**The website doesn't talk to the desktop app.** Browsers ask for permission before a site may reach localhost, and neither needs the other.

## The tutor

The tutor sits beside the lesson. It sees the lesson, the learner's code, the tests and the compiler's last answer, and it has tools to read the manual, look at progress, try code with the compiler and write exercises. The learner chooses what powers it:

1. **An AI program on the computer** (desktop app). Claude Code, Codex, or any agent that speaks the Agent Client Protocol. The app finds the ones that are installed and uses the account the learner is signed in with. An agent gets our tools and nothing it could change the computer with. Where an agent can't be held to that, it asks and the learner decides. OpenCode gets settings of ours, because it may otherwise run commands without asking.
2. **A key** (website and desktop app). Claude, OpenAI, or any address that works like either, including models on the learner's own computer.
3. **The learner's own AI app.** `bloodletter mcp` offers the same teaching to any MCP client, for people who would rather stay there.

The tutor's guide and the tools' descriptions are what make an AI a tutor: teach one concept at a time, let the learner write the code, hint before answering, and believe the compiler over its own memory. Change them with the same care as code.

The MCP server speaks two forms of the protocol. Since `2026-07-28` there is no handshake and every request names its version. Earlier versions start with `initialize`. AI apps move at their own speed, so keep both until the older ones are gone. We write the server ourselves because Blood's own `mcp` package starts at version `2025-06-18` and refuses several messages on one line, which `2025-03-26` allows. When nobody needs the older versions, use the package.

## Concepts, exercises and packs

A **concept** is one idea to learn. It has a name, an explanation, an example that the compiler runs, the concepts it needs first, the manual pages that explain it, and the compiler errors that point to it. Blood names each of its errors, such as `use_after_move`, so a learner's real mistakes lead to the right concept.

An **exercise** belongs to one concept and has a prompt, starting code, a solution and tests. The starting code must fail: either with one named compiler error, or by compiling and failing the tests. Exercises that pass the checks are saved and used again in later lessons.

A **pack** holds the concepts and exercises for one language or library, where its manual comes from, and how to check code. Blood is one pack and each library is another. Keep this boundary clear, but don't build support for other languages before Blood works.

The manual has four parts. The pages about the language are made of the lessons. The pages about the standard library are ours, for learners, with signatures from the pinned toolchain and examples that it runs. The pages about the learner's own programs are ours too, and cover what the course doesn't need, such as Blood's commands and extensions for editors. Blood's own guides come last, unchanged, because they are written for people and AI agents who know the language. The tutor reads those.

The Blood pack takes its facts from the pinned toolchain: `blood guide TOPIC --json`, `share/skill/std.sig`, `share/skill/pkg.sig`, `share/skill/references/errors.md`, and for changes `share/migrations/UPGRADE.md` and `share/migrations/api-diff.txt`.

**Running code.** Checking an exercise compiles it and runs its tests in Blood's own evaluator, on the learner's machine. Exercise packages get `caps: []`, `test_caps: []` and no `ffi`, so the compiler refuses code that asks for files, processes, the network or C. The website's compiler does the same. An exercise can therefore have a `main`, but not one that prints. The examples in the lessons may also use `.Env` and `.Stdio`, so that they can show a whole program: `verify` compiles them, and the evaluator that runs their tests can't print or read arguments for real. Every run has a time limit, a temporary folder of its own and only the environment variables that Blood needs. The files that Blood keeps for a package go into the temporary folder too. Otherwise they stay in the learner's home folder, with more than 100 MB for each answer. The kernel also limits the memory and processor time of each process, because a wrong answer can easily loop forever while filling memory, and because stopping Blood doesn't stop the tests it started. Preparing the library, which Blood does once on every computer, has no limit on processor time: it runs nobody's code, and Blood keeps nothing if it is stopped halfway. macOS has no memory limit of this kind. This limits accidents. It isn't a security sandbox, because Blood's ownership checker has known gaps.

## Levels

| Level | Evidence |
|---|---|
| Unseen | None |
| Read | Read the page or an explanation |
| Helped | Solved an exercise after a hint |
| Alone | Solved an exercise without a hint |
| Kept | Solved one without a hint when a review was due |

A lesson is finished when all its exercises are solved. Until then it counts as partly solved, and the course returns to it before it goes on to a new one. Exercises that an AI wrote don't count for this. When the learner had help today with every exercise that is left, the course goes on without the lesson and returns to it the next day.

Asking for the solution is a miss, and moves `Alone` and `Kept` back to `Helped`. A wrong attempt is not a miss and is not recorded, so trying costs nothing. Reviews come after 1, 3, 9, 27 and then 81 days. Needing a hint in a review starts the gaps again.

An exercise solved on the same day as a hint or its solution counts as `Helped`, however it is reported, because copying isn't knowing. A review starts with the exercise, not with an explanation.

The tutor notes when it gives a fix away, so a level is only as honest as that note. An exercise should be hard to pass without the idea it teaches. Code the learner shouldn't change belongs in the tests file, where they can't change it.

## Next

1. Lessons for Blood's own packages, such as `http` and `sql`. The website's compiler has to bring them first.
2. Following Blood releases: run every exercise against a new version, mark the concepts it changed, and offer them for review.
3. Installers for macOS and Windows.
