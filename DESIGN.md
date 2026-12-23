# Bloodletter design

Bloodletter helps people learn programming languages and their libraries. Blood is the first language. An AI does the tutoring. Bloodletter holds the manual, checks the exercises and remembers what the learner knows.

## Rules

1. **The compiler checks the tutor.** Blood is too new for AI models to know well, so a tutor will sometimes be wrong. No exercise reaches a learner until its solution passes and its starting code fails the way it is meant to.
2. **Knowledge needs evidence.** Only finished exercises and later recall raise a level. Code in the learner's repositories proves nothing, because an agent may have written it.
3. **Knowledge can go stale.** When a release changes something a concept depends on, the concept is marked as changed and its exercises run again.
4. **Any AI works.** Nothing depends on one provider.
5. **Local first.** Progress stays on the learner's machine. Nothing is sent anywhere except to the AI the learner connects.
6. **No secrets through unaudited TLS.** Blood's own TLS is unaudited. Until that changes, requests that carry an API key go through `curl`, with the key passed on standard input and never in the arguments.

## Shape

One core written in Blood, one web interface, two ways to run them.

| Part | What it does |
|---|---|
| `bloodletter.core` | Concepts, levels, reviews and exercise rules. No files, network or clock. Compiles natively and to WebAssembly. |
| Local app | One Blood program. Serves the interface on localhost, runs the compiler, stores progress, speaks MCP and starts agents over ACP. |
| Web version | The same interface with the core as WebAssembly. Works offline after the first visit. |
| Interface | Svelte, with Monaco as the code editor. |
| `monaco-blood` | Blood support for Monaco, as an npm package that other projects can use. |

There is no Electron. The local app opens in the browser, and a small native window can come later.

**The web version can't check new code yet.** The Blood compiler isn't known to run in a browser. It has an evaluator that needs no LLVM, so this may be possible, and it is worth its own experiment. Until then the web version has the manual, the exercises that were already checked, and progress. It never runs learners' code on a server.

**The hosted site doesn't talk to the local app.** Browsers ask for permission before a site may reach localhost. The local app serves its own copy of the interface instead.

## Connecting an AI

1. **MCP.** The learner's own agent uses Bloodletter's tools. This comes first because it needs no interface and no key.
2. **ACP.** Bloodletter starts the learner's agent and gives it the same MCP server when it opens a session. Local app only.
3. **API.** Any OpenAI-compatible or Anthropic-compatible address and key. This needs a tutor loop of our own, so it comes last.

The MCP server speaks two forms of the protocol. Since `2026-07-28` there is no handshake and every request names its version. Earlier versions start with `initialize`. AI apps move at their own speed, so keep both until the older ones are gone.

A tool's descriptions and the server's instructions are what make the AI a tutor: teach one concept at a time, let the learner write the code, hint before answering, and believe the compiler over its own memory. Change them with the same care as code.

## Concepts, exercises and packs

A **concept** is one idea to learn. It has a name, the concepts it needs first, the manual pages that explain it, and the compiler errors that point to it. Blood names each of its errors, such as `use_after_move`, so a learner's real mistakes lead to the right concept.

An **exercise** belongs to one concept and has a prompt, starting code, a solution and tests. The starting code must fail: either with one named compiler error, or by compiling and failing the tests. Exercises that pass the checks are saved and used again in later lessons.

A **pack** holds the concepts and exercises for one language or library, where its manual comes from, and how to check code. Blood is one pack and each library is another. Keep this boundary clear, but don't build support for other languages before Blood works.

The Blood pack reads its manual from the installed toolchain: `blood guide TOPIC --json`, `share/skill/std.sig`, `share/skill/pkg.sig`, `share/skill/references/errors.md`, and for changes `share/migrations/UPGRADE.md` and `share/migrations/api-diff.txt`.

**Running code.** Checking an exercise compiles and runs it on the learner's machine. Exercise packages get `caps: []`, `test_caps: []` and no `ffi`, so the compiler refuses code that asks for files, processes, the network or C. Every run has a time limit, a temporary folder of its own and only the environment variables that Blood needs. The kernel also limits the memory and processor time of each process, because a wrong answer can easily loop forever while filling memory, and because stopping Blood doesn't stop the tests it started. macOS has no memory limit of this kind. This limits accidents. It isn't a security sandbox, because Blood's ownership checker has known gaps.

## Levels

| Level | Evidence |
|---|---|
| Unseen | None |
| Read | Read the page or an explanation |
| Helped | Solved an exercise after a hint |
| Alone | Solved an exercise without a hint |
| Kept | Solved one without a hint when a review was due |

Asking for the solution is a miss, and moves `Alone` and `Kept` back to `Helped`. A wrong attempt is not a miss and is not recorded, so trying costs nothing. Reviews come after 1, 3, 9, 27 and then 81 days. Needing a hint in a review starts the gaps again.

An exercise solved on the same day as a hint or its solution counts as `Helped`, however it is reported, because copying isn't knowing. A review starts with the exercise, not with an explanation.

The learner's AI reports whether it gave a hint, so a level is only as honest as that report. An exercise should be hard to pass without the idea it teaches. Code the learner shouldn't change belongs in the tests file, where they can't change it.

## First slice

One subject, ownership, working from start to finish in an MCP client.

- `bloodletter mcp` speaks MCP over standard input and output.
- About ten ownership concepts, each with its manual section and its error names.
- At least one checked exercise per concept.
- Tools to list concepts and progress, read the manual, propose an exercise and have it checked, and submit an answer.
- Progress saved in the user's data folder, written so that a crash can't corrupt it.
- Tests that cover the whole loop without a network or an AI.

It is done when a learner can say "help me learn ownership" to an MCP client, solve an exercise, close everything, and find their progress there the next day.

## Order after that

1. The interface in the local app: manual, exercises and progress.
2. The web version.
3. Following Blood releases, and packs for its libraries.
4. ACP, then APIs.
