/**
 * Blood's own guides, as the manual names them. `false` hides the two that are lists of abbreviations for
 * AI agents: our pages about the language and the standard library say the same in full.
 */
export const guides = {
	overview: false,
	std: false,
	language: ['Syntax', 'Types, matching, loops, generics, traits and closures.'],
	ownership: ['Ownership and memory', 'Borrowing, moving, views, linear types and cloning.'],
	effects: ['Effects and errors', 'Services, failures, cleanup and diagnostic codes.'],
	bytes: ['Bytes and text', 'Byte slices, buffers, readers and UTF-8.'],
	packages: ['Packages', 'Package files, workspaces, dependencies and the packages that Blood provides.'],
	concurrency: ['Concurrency', 'Tasks, channels, shared values and cancellation.'],
	testing: ['Testing', 'Tests, assertions, test services and random inputs.'],
	ui: ['User interfaces', 'Windows, and interfaces that run in a terminal.'],
	perf: ['Performance', 'Measuring, budgets, overflow handling and SIMD.'],
	ffi: ['C code and WebAssembly', 'Calling C, being called from C, and WebAssembly builds.'],
	style: ['Style', 'Common ways to write things, and ones to avoid.'],
	naming: ['Naming', "The words that Blood's own code uses, and when."],
	traps: ['Common mistakes', 'Compiler and runtime problems, and what Blood cannot do yet.'],
	upgrading: ['Upgrading', 'Moving a program to a newer version of Blood.']
};
