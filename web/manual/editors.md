The lessons need no other editor. To write programs of your own, use an editor that knows Blood. That takes an extension, which is an add-on for the editor, also called a plugin. It colours the code. Most extensions also use Blood's language server, a program that runs beside the editor. The editor then shows the compiler's errors, explains the function under the pointer and opens the place where something is defined.

The language server is part of Blood. Most of the extensions are made by volunteers, not by the makers of Blood. Blood changes often, so update the extension when you update Blood.

A program has a folder of its own. The file `package.blood` in it says what the program is called and which function runs first, which is usually `main`. In a terminal, the command `blood new hello` makes such a folder, called `hello`, with a small program in it. Open that folder in the editor, not a single file, so that the extension finds the whole program.

## Blood itself

Most of these extensions use the Blood on your computer, so install it first. [Blood's own instructions](https://github.com/anomalyco/blood#get-started) have the commands, which you enter in a terminal, and list what else your computer needs. Blood for Windows is experimental.

If you have the Bloodletter app for Linux, you already have Blood. Enter `/usr/lib/bloodletter/blood` as the path of Blood in the settings of the extension. The editor can then show errors. To test and run programs, Blood also needs Clang, a compiler for C, in version 16 or newer.

## VS Code and Cursor

[Blood Lang Tools](https://marketplace.visualstudio.com/items?itemName=r5n.blood-tools) shows errors, suggests names while you type, renames them everywhere and runs tests. It can also debug, which means running a program step by step, and needs LLDB for that. In Visual Studio Code (VS Code, or `vscode`), search for `Blood Lang Tools` in the Extensions view. Check that the publisher is `r5n`, because other extensions have similar names. Cursor, Windsurf and VSCodium get it from [Open VSX](https://open-vsx.org/extension/r5n/blood-tools). Its command `Blood Lang Tools: New Project` makes a folder for a new program. When the editor asks whether you trust the folder, say yes if the code is yours. The setting for the path of Blood is `bloodTools.path`.

[Bloodier](https://marketplace.visualstudio.com/items?itemName=bloodier.bloodier) formats code, which Blood itself can't do yet. It also shows errors and runs tests, but it can't rename or debug. Its maker has tested it only on macOS, with Blood 0.0.19. The setting for the path of Blood is `bloodier.compilerPath`. Use one of the two extensions, because both show the compiler's errors.

## JetBrains IDEs

[Blood Language](https://plugins.jetbrains.com/plugin/37676-blood-language) works in IntelliJ IDEA, PyCharm, WebStorm, CLion and the other JetBrains IDEs, and in Android Studio, from version 2026.2. It shows errors, suggests names while you type, renames them everywhere, and runs programs and tests. Search for it in Settings, under Plugins. The path of Blood is in Settings, under Languages & Frameworks, Blood.

## Zed

Zed's own list has no extension for Blood yet, so you install one from a folder. Download the repository of [blood-zed](https://github.com/WillCraig/blood-zed), run the command `zed: install dev extension` in Zed and choose that folder. It adds colours, the language server and buttons that run tests. Zed builds the extension on your computer, which needs Rust, installed with [rustup](https://rustup.rs). If the extension doesn't find Blood, it downloads a copy, but only for showing errors. The buttons work only if you have installed Blood yourself.

## Neovim

The makers of Blood have [files and instructions for Neovim](https://github.com/anomalyco/blood/blob/HEAD/editors/nvim/README.md). They cover colours, indentation, folding and the language server, and need Neovim 0.11 or newer.

## Emacs

[blood-ts-mode](https://github.com/GodJeam/blood-ts-mode) adds colours, indentation, the language server and commands that check, test and run your code. It needs Emacs 29.1 or newer, built with Tree-sitter 0.25 or newer, and a C compiler such as Clang. Run its command `blood-ts-install-grammar` once, or the code has no colours.

## Sublime Text

The makers of Blood have [a file for Sublime Text](https://github.com/anomalyco/blood/blob/HEAD/editors/sublime/README.md) that adds colours. It doesn't show errors.

## Other editors

Many editors can use any language server. Set yours to start the command `blood lsp` for files that end in `.blood`, in the folder that has your `package.blood` or `workspace.blood`. The server uses standard input and output. It can't suggest names, rename or format yet.

## Your own website

[monaco-blood](https://github.com/aewing/monaco-blood) adds Blood to Monaco, a code editor for web pages. It colours the code and helps with brackets, comments and indentation. [blood-web](https://github.com/vibesdotdev/blood-web) is Blood's own compiler for web pages. It checks code and runs tests without a server. Both are free npm packages that we make, and this course uses them.

To colour code without an editor, use Blood's [TextMate grammar](https://github.com/anomalyco/blood/blob/HEAD/editors/textmate/blood.tmLanguage.json) with a highlighter such as Shiki.
