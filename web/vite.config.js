import { svelte } from '@sveltejs/vite-plugin-svelte';
import { preprocess } from 'svelte/compiler';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import * as runes from './src/generated/svelte-compiler.js';

export default defineConfig({
	base: './',
	plugins: [svelte({ compiler: { ...runes, preprocess }, compilerOptions: { runes: true } })],
	resolve: {
		alias: { 'monaco-blood': fileURLToPath(new URL('../editors/monaco/src/index.ts', import.meta.url)) }
	},
	build: { target: 'es2024', chunkSizeWarningLimit: 6000 },
	worker: { format: 'es' }
});
