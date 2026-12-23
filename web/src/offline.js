// The service worker. The build puts `made` and `files` above this line. A new version waits until
// a page asks for it, or every open page has closed. Another page that is still open then goes on with the
// version it has, so the one before is kept too.
const SHELF = 'bloodletter-site-';
const known = new Set(files.map((file) => new URL(file, self.registration.scope).href));

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(SHELF + made).then((shelf) => shelf.addAll([...known].map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(tidy());
});

self.addEventListener('message', (event) => {
	if (event.data === 'take over') self.skipWaiting();
});

async function tidy() {
	// Oldest first. This version is among them, and is the last but for one that is just arriving.
	const shelves = (await caches.keys()).filter((name) => name.startsWith(SHELF));
	for (const name of shelves.slice(0, Math.max(0, shelves.indexOf(SHELF + made) - 1))) await caches.delete(name);
	// The compiler from before blood-web kept it.
	for (const name of await caches.keys()) if (name.startsWith('bloodletter-compiler-')) await caches.delete(name);
	await self.clients.claim();
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = request.mode === 'navigate' && !known.has(request.url) ? self.registration.scope : request.url;
	if (known.has(url)) event.respondWith(kept(url, request));
	else if (url.startsWith(`${self.registration.scope}assets/`)) event.respondWith(earlier(request));
});

async function kept(url, request) {
	const shelf = await caches.open(SHELF + made);
	return (await shelf.match(url)) ?? fetch(request);
}

/** A part of the version before, for a page that still shows it. */
async function earlier(request) {
	for (const name of await caches.keys()) {
		const found = name.startsWith(SHELF) && (await (await caches.open(name)).match(request.url));
		if (found) return found;
	}
	return fetch(request);
}
