# Working on Bloodletter

Read [DESIGN.md](DESIGN.md) first. Its rules come before convenience.

## Setup

`tools/setup.sh` installs the Blood version this repo is pinned to and fetches its packages. Then:

```bash
export PATH="$HOME/.blood/bin:$PATH"
blood check                     # types and ownership
blood test                      # all tests; add -k NAME for one
blood lint                      # before finishing
blood build pkg/app -o out/bloodletter
out/bloodletter verify          # the built-in exercises; add a subject, concept or exercise for fewer
tools/lesson_test.py out/bloodletter    # a whole lesson, as an AI app would do it
```

The interface is in `web`, and needs Node:

```bash
tools/web-assets.sh             # the Svelte compiler, our WebAssembly module and the manual
(cd web && npm ci && npm test && npm run build)
tools/package.sh                # the desktop app, in out/app and as a package
```

The website's compiler is the npm package [`blood-web`](https://github.com/vibesdotdev/blood-web). Change the compiler there, not here. Its Blood version has to be the one this repo is pinned to, and `npm test` checks that.

`npm run test:browsers` in `web` makes a first visit to the built website in Chromium, Firefox and WebKit. `BROWSERS=chromium` tries only that one. The `check` workflow runs it in Playwright's container image, which has all three.

`npm run test:live` in `web` tries the tutor with a real model: set `TUTOR_ADDRESS`, `TUTOR_MODEL` and, if needed, `TUTOR_KEY`. The `tutor` workflow does the same on GitHub.

`BLOODLETTER_PAGES=web/dist` lets a freshly built `pkg/desktop` use the interface without packaging it, and `BLOODLETTER_HOME` keeps its progress apart from yours. WebAssembly builds need `clang` 21 or newer, with a `wasm-ld` at least as new. `BLOOD_CC` names another `clang`.

Merging to `main` publishes. The `site` workflow puts the website online, and the `release` workflow releases the app if its version is new. To release the app, raise `VERSION` in `pkg/app/src/mcp.blood`.

The `release` workflow builds the Linux packages and the Mac app, installs them on each system that we support and publishes the Linux packages. `tools/sign-mac.sh` signs the Mac app that it built, on a Mac with the certificate.

## Look before writing

Blood is new, so don't write it from memory.

- `blood guide list` shows the topics. Start with `language`, `ownership`, `effects`, `std` and `traps`.
- `blood map --sig std.text` lists a namespace, and `blood show SYMBOL --sig` shows one definition.
- `blood guide packages` lists Blood's own packages, such as `jsonrpc`, `md` and `http`.
- Write a helper by hand only when the standard library and those packages have nothing that fits.

## Code

- `bloodletter.core` stays free of files, network and clock. Pass those facts in.
- Name packages `bloodletter.NAME` in `pkg/NAME`, with tests beside the code in `*_tests.blood`.
- Mark what other packages use `pub` and the rest `priv`.
- Comments say what the code can't. Four-space indentation.
- Fail with an error that names the problem. Never guess quietly.
- `bloodletter mcp` writes only protocol messages to standard output.
- After changing a lesson or an exercise, run `verify` on it. The unit tests can't run the compiler.
- Nobody who uses Bloodletter should ever need a terminal. If something can only be done in one, it isn't finished.
- The website and the desktop app show the same interface. `web/src/lib/desk.js` says which of the two it is.

## Lessons

Write for someone who is new to programming, in a way that doesn't slow down someone who isn't.

- Name a lesson after the standard term, such as "Closures" or "Integer overflow", so that people can look it up.
- Say early what the thing is. A lesson can also begin with its example, or with the problem that the thing solves. Explain each term where it first appears.
- Say literally what the code does. No metaphors, slogans, riddles, rhetorical questions or clever closing lines. Code doesn't promise, forget or keep secrets.
- Use the same word for the same thing: a function returns a value, a call fails, the compiler rejects code.
- Keep the text of a lesson under 160 words. Commands, settings and rare cases go on a page in the manual, such as `web/manual/programs.md`.
- Give each lesson one short example. It must not contain the answer to its exercises. `verify` runs it, but not the text. Check each claim in the text with `blood show`, or with a small program that would fail if the claim were false.
- The example and the exercises use only what this lesson or an earlier one explains, such as `else if` or `+=`.
- A rule in the text must also hold for the lesson's example and exercises. If it has an exception that they show, state the exception.
- `web/manual/library.txt` holds the manual's pages about the standard library. The same rules apply. `tools/manual.mjs` adds the signatures and runs the examples.
- `web/manual/editors.md` lists extensions for editors. Before you add one, look at what its published package contains, downloads and runs. Say what it needs, and prefer one that uses the learner's own Blood.
- An exercise says what the function should do, what is wrong now and what to use, with a sample result if it helps. Vary the order and the wording. Exercises that all follow one script are tiring to read.
- Show what the learner will see: the output, or the compiler's message for a likely mistake. Copy it from a real run.
- To find out if a new wording is better, show both versions to readers in random order, without saying which is new. Ask which one a beginner and an experienced developer understand better.

## Changes

- Work on a branch and open a pull request. The `check` workflow must pass.
- Every job in a workflow has a `timeout-minutes` of 10 at most. About three times what it normally takes is enough: some of GitHub's computers are twice as slow as others. If a job gets too slow, split it into jobs that run at the same time.
- Say in the pull request what you tested and what you didn't.
- Never commit keys, tokens or a learner's progress file.
- Committed files hold no personal names, quotes from conversations or dated decision notes. State the rule itself.
