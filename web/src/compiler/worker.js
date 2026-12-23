// Runs the compiler beside the page, so typing stays smooth while it works.
import files from '../generated/checker.json';
import { Compiler } from './module.js';

const SHELF = 'bloodletter-compiler-';
const total = [files.module, ...files.library].reduce((sum, file) => sum + file.size, 0);
let arrived = 0;

/** Keeps the compiler on this device, where the browser allows that. */
async function shelf() {
	if (!self.caches) return;
	const name = SHELF + files.made;
	for (const old of await caches.keys()) if (old.startsWith(SHELF) && old !== name) await caches.delete(old);
	return caches.open(name);
}

async function load({ name, size }, base, kept) {
	const url = new URL(`${name}?${files.made}`, base).href;
	const saved = await kept?.match(url);
	const response = saved ?? (await fetch(url));
	if (!response.ok) throw Error(`The compiler didn't arrive (${response.status}).`);
	const parts = [];
	let own = 0;
	for await (const part of response.body) {
		parts.push(part);
		// Some servers unpack the file on the way, so more can arrive than was sent.
		const counted = Math.min(own + part.length, size);
		arrived += counted - own;
		own = counted;
		self.postMessage({ arrived: arrived / total });
	}
	const packed = new Uint8Array(await new Blob(parts).arrayBuffer());
	const zipped = packed[0] === 0x1f && packed[1] === 0x8b;
	const bytes = zipped ? new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : packed;
	// Only a whole file is worth keeping. A full disk just means it is fetched again next time.
	if (!saved) await kept?.put(url, new Response(packed)).catch(console.warn);
	return bytes;
}

let compiler;

async function open(base) {
	const kept = await shelf().catch(console.warn);
	const [wasm, ...library] = await Promise.all([files.module, ...files.library].map((file) => load(file, base, kept)));
	const opened = await Compiler.open(wasm, files.library.map(({ path }, n) => [path, library[n]]));
	self.postMessage({ ready: true });
	return opened;
}

self.onmessage = async ({ data }) => {
	if (data.base) {
		compiler = open(data.base);
		compiler.catch((error) => self.postMessage({ broken: error.message }));
		return;
	}
	try {
		self.postMessage({ id: data.id, answer: (await compiler).judge(data.code, data.tests) });
	} catch (error) {
		self.postMessage({ broken: error.message });
	}
};
