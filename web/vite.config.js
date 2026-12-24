import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { preprocess } from 'svelte/compiler';
import { defineConfig } from 'vite';
import * as runes from './src/generated/svelte-compiler.js';

/** What blood-web fetches for the first check, in megabytes. */
const packed = new URL('dist/', import.meta.resolve('blood-web/package.json'));
const compilerSize = readdirSync(packed).filter((name) => name.endsWith('.zst')).reduce((sum, name) => sum + statSync(new URL(name, packed)).size, 0);

/** Adds the notices for the fonts and for what two packages contain themselves. */
const notices = {
	name: 'notices',
	enforce: 'post',
	generateBundle: {
		order: 'post',
		handler(_, bundle) {
			const more = ['node_modules/monaco-editor/ThirdPartyNotices.txt', 'node_modules/blood-web/dist/LICENSES.txt', 'src/fonts/OFL.txt'].map((name) => `\n\n## From ${name.replace('node_modules/', '')}\n\n${readFileSync(new URL(name, import.meta.url), 'utf8')}`);
			bundle['licenses.txt'].source += more.join('');
		}
	}
};

/** Writes the service worker that keeps this build on the visitor's device. */
const offline = {
	name: 'offline',
	enforce: 'post',
	generateBundle: {
		order: 'post',
		handler(_, bundle) {
			const hash = createHash('sha256');
			for (const file of Object.values(bundle)) hash.update(file.fileName).update(file.type === 'chunk' ? file.code : file.source);
			// blood-web keeps the compiler on the device itself, once a check needs it.
			const files = ['./', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png', ...Object.keys(bundle).filter((name) => name !== 'index.html' && !name.endsWith('.zst'))];
			const source = `const made = '${hash.digest('hex').slice(0, 16)}';\nconst files = ${JSON.stringify(files)};\n${readFileSync(new URL('src/offline.js', import.meta.url), 'utf8')}`;
			this.emitFile({ type: 'asset', fileName: 'offline.js', source });
		}
	}
};

export default defineConfig({
	base: './',
	plugins: [svelte({ compiler: { ...runes, preprocess }, compilerOptions: { runes: true } }), notices, offline],
	build: {
		target: 'es2024',
		license: { fileName: 'licenses.txt' },
		chunkSizeWarningLimit: 6000,
		// Vite would write the smallest of these into the script, and our security policy refuses to fetch that.
		assetsInlineLimit: (name) => (name.endsWith('.zst') ? false : undefined)
	},
	define: { 'import.meta.env.COMPILER_MB': Math.round(compilerSize / 1e6) },
	// Bundled ahead for `npm run dev`, it wouldn't find its worker and files.
	optimizeDeps: { exclude: ['blood-web'] },
	worker: { format: 'es' }
});
