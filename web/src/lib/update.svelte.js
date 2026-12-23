// New versions of the website. The service worker fetches them while the learner works.
import { desktop } from './desk.js';

class Update {
	/** A new version has arrived and waits. */
	ready = $state(false);
	#waiting;

	async watch() {
		if (desktop || !import.meta.env.PROD || !navigator.serviceWorker) return;
		const found = await navigator.serviceWorker.register('./offline.js');
		// One that arrived during an earlier visit. Nothing has been started on this page yet.
		if (found.waiting && navigator.serviceWorker.controller) {
			this.#waiting = found.waiting;
			return this.take();
		}
		found.addEventListener('updatefound', () => {
			const arriving = found.installing;
			arriving.addEventListener('statechange', () => {
				// Without a controller this is the first visit, and the page already is the newest.
				if (arriving.state !== 'installed' || !navigator.serviceWorker.controller) return;
				this.#waiting = arriving;
				this.ready = true;
			});
		});
		// A page that stays open for days has to look for itself.
		setInterval(() => found.update().catch(() => {}), 3_600_000);
	}

	/** Shows the new version. Answers and progress are kept, and a talk with the tutor ends. */
	take() {
		// If another page took it already, the new one is in charge and nothing will change hands.
		if (this.#waiting.state !== 'installed') return location.reload();
		navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
		this.#waiting.postMessage('take over');
	}
}

export const update = new Update();
