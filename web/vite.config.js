import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { preprocess } from 'svelte/compiler';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import * as runes from './src/generated/svelte-compiler.js';

/** Writes the service worker that keeps this build on the visitor's device. */
const offline = {
	name: 'offline',
	enforce: 'post',
	generateBundle: {
		order: 'post',
		handler(_, bundle) {
			const hash = createHash('sha256');
			for (const file of Object.values(bundle)) hash.update(file.fileName).update(file.type === 'chunk' ? file.code : file.source);
			const files = ['./', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png', ...Object.keys(bundle).filter((name) => name !== 'index.html')];
			const source = `const made = '${hash.digest('hex').slice(0, 16)}';\nconst files = ${JSON.stringify(files)};\n${readFileSync(new URL('src/offline.js', import.meta.url), 'utf8')}`;
			this.emitFile({ type: 'asset', fileName: 'offline.js', source });
		}
	}
};

export default defineConfig({
	base: './',
	plugins: [svelte({ compiler: { ...runes, preprocess }, compilerOptions: { runes: true } }), offline],
	resolve: {
		alias: { 'monaco-blood': fileURLToPath(new URL('../editors/monaco/src/index.ts', import.meta.url)) }
	},
	build: { target: 'es2024', chunkSizeWarningLimit: 6000 },
	worker: { format: 'es' }
});
