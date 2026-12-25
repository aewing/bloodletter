# Bloodletter

Learn to write [Blood](https://github.com/anomalyco/blood) with an AI tutor that the compiler keeps honest.

Bloodletter is a website and a desktop app. Both have the same lessons, exercises, manual and tutor.

**[Open the website](https://bloodletter.vibes.dev/)** or **[download the app for Linux](https://github.com/aewing/bloodletter/releases/latest)**

The app is a `.deb` package for Ubuntu 22.04 and later. Other systems based on Debian may work, but we don't test them. Open it with a double-click to install it. There is no app for macOS or Windows yet.

> [!NOTE]
> This is an early version, and so is Blood: its makers call it early pre-alpha and advise against using it in production.

## What you get

- **A course.** 63 short lessons in twelve subjects, from functions and loops to packages, concurrency, files and JSON, with 84 exercises. Each lesson explains one thing with a short example, names the compiler errors you may see and links to the manual.
- **The real compiler.** Blood itself checks your code and runs the tests. On the website it runs inside the page, and the app brings its own copy, so there is nothing to install.
- **A tutor.** It sees your lesson, your code and what the compiler said, and it nudges before it tells. It can try code with the compiler before it shows you any.
- **A memory.** Solving something alone counts for more than solving it with help, and lessons come back for review just before you'd forget them.

Everything works without a connection, except the tutor.

## The tutor

Bring the AI you already have:

- **In the app:** Claude Code, Codex, or any agent that speaks the [Agent Client Protocol](https://agentclientprotocol.com), such as OpenCode, Gemini or GitHub Copilot. The app finds what is installed and uses the account you're signed in with.
- **In the app and on the website:** a key for Claude or OpenAI, or the address of any service that works like one of them, including models on your own computer.

If you'd rather stay in your AI app, the program is also an MCP server: `bloodletter mcp`.

## Your data

Your progress stays on your computer: in the browser on the website, and in `~/.local/share/bloodletter` with the app. Your code is checked there too. Only the tutor you choose gets to see your lesson, your code and your progress. A key you enter is sent only to its own service.

Exercises can't use files, the network or C code, and they are stopped if they run too long. That limits accidents, but it isn't a security sandbox.

## Working on it

[DESIGN.md](DESIGN.md) explains how it fits together. [AGENTS.md](AGENTS.md) has the setup and conventions.

The code editor is Monaco with [`monaco-blood`](https://github.com/aewing/monaco-blood), our npm package that adds Blood to it. Other projects can use it as well. The manual says how to [make a program](https://bloodletter.vibes.dev/#/manual/programs), and its page about [editors](https://bloodletter.vibes.dev/#/manual/editors) lists extensions for VS Code, JetBrains IDEs, Zed, Neovim and others.

## License

[MIT](LICENSE). Blood is also under the MIT license, and the website and the app include its compiler. [licenses.txt](https://bloodletter.vibes.dev/licenses.txt) has the licenses of everything else that they include.
