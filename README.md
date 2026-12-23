# Bloodletter

Learn to write [Blood](https://github.com/anomalyco/blood) with an AI tutor that the compiler keeps honest.

> [!NOTE]
> This is the start of the project. There is nothing to install yet.

You ask your own AI, such as Claude or Codex, to teach you something: "help me learn ownership". It uses Bloodletter as a tool, and Bloodletter does the parts an AI is bad at:

- **It has the manual.** The guide and API signatures come from the Blood compiler you have installed, so they match your version.
- **It checks every exercise.** The compiler has to accept the solution and reject the broken version with the expected error before you see it.
- **It remembers what you know.** Reading a page, solving with a hint, solving alone and still knowing it weeks later all count differently.
- **It notices when Blood changes.** Concepts you learned get marked when a new release changes them.

It will run as a local app, with a web version that works offline. Blood comes first, then its libraries, then other languages.

[DESIGN.md](DESIGN.md) has the plan. [AGENTS.md](AGENTS.md) has the setup and conventions for working on it.

## License

[MIT](LICENSE)
