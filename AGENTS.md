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

WebAssembly builds need a `wasm-ld` at least as new as `clang`.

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
- After changing an exercise, run `verify` on it. The unit tests can't run the compiler.

## Changes

- Work on a branch and open a pull request. The `check` workflow must pass.
- Say in the pull request what you tested and what you didn't.
- Never commit keys, tokens or a learner's progress file.
- Committed files hold no personal names, quotes from conversations or dated decision notes. State the rule itself.
