# Bloodletter

Learn to write [Blood](https://github.com/anomalyco/blood) with an AI tutor that the compiler keeps honest.

> [!NOTE]
> This is an early version. It teaches one subject, ownership, in ten steps. There is no interface of its own yet: you use it through your AI app.

You ask your own AI, such as Claude or Codex, to teach you something: "help me learn ownership". It uses Bloodletter as a tool, and Bloodletter does the parts an AI is bad at:

- **It has the manual.** The text comes from the Blood compiler you have installed, so it matches your version.
- **It checks every exercise.** The solution has to pass, and the starting code has to fail with the expected error, before you see it.
- **It checks your answers.** The compiler and the exercise's tests decide, not the AI.
- **It remembers what you know.** Hearing an explanation, solving with a hint, solving alone and still knowing it weeks later all count differently, and it tells your AI when a review is due.

## Try it

You need Git, curl and one of these:

- **Linux** with Clang 16 or newer.
- **macOS 15 or newer on Apple silicon** with the Xcode Command Line Tools. Nobody has tried Bloodletter on macOS yet.

```bash
git clone https://github.com/aewing/bloodletter
cd bloodletter
tools/setup.sh        # installs the Blood version and packages this repo uses
mkdir -p ~/.local/bin
~/.blood/bin/blood build pkg/app -o ~/.local/bin/bloodletter
```

Then connect your AI app. For Claude Code:

```bash
claude mcp add --scope user bloodletter -- ~/.local/bin/bloodletter mcp
```

For Codex:

```bash
codex mcp add bloodletter -- ~/.local/bin/bloodletter mcp
```

Any other app that can start an MCP server works too. The command is `bloodletter mcp`.

Now start a new session and say "help me learn ownership in Blood".

## Your files

Your progress is in `~/.local/share/bloodletter`, or in the folder that `BLOODLETTER_HOME` names. It stays on your machine, except for what your AI app reads through the tools.

Exercises are compiled and run on your machine. They can't use files, the network or C code, and they are stopped if they run too long. On Linux they are also stopped if they use too much memory. That limits accidents, but it isn't a security sandbox.

## What comes next

An interface with the manual and a code editor, then a web version that works offline, then Blood's libraries, then other languages.

[DESIGN.md](DESIGN.md) has the plan. [AGENTS.md](AGENTS.md) has the setup and conventions for working on it.

## License

[MIT](LICENSE)
