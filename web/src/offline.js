// The service worker. The build puts `made` and `files` above this line. A new version waits until
// every open page has closed, so a page never gets half of one version and half of another.
const SHELF = 'bloodletter-site-';
const known = new Set(files.map((file) => new URL(file, self.registration.scope).href));

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(SHELF + made).then((shelf) => shelf.addAll([...known].map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(tidy());
});

async function tidy() {
	for (const name of await caches.keys()) if (name.startsWith(SHELF) && name !== SHELF + made) await caches.delete(name);
	await self.clients.claim();
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = request.mode === 'navigate' ? self.registration.scope : request.url;
	if (request.method === 'GET' && known.has(url)) event.respondWith(kept(url, request));
});

async function kept(url, request) {
	const shelf = await caches.open(SHELF + made);
	return (await shelf.match(url)) ?? fetch(request);
}
