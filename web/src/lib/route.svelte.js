// The page is in the address after `#`, so back, forward and links work with no server.
const read = () => {
	const [view = '', id = ''] = location.hash.replace(/^#\/?/, '').split('/');
	return { view: view === 'manual' ? 'manual' : 'learn', id: decodeURIComponent(id) };
};

let current = $state(read());
addEventListener('hashchange', () => (current = read()));

export const route = {
	get view() { return current.view; },
	get id() { return current.id; }
};
export const link = (view, id = '') => `#/${view}${id && `/${encodeURIComponent(id)}`}`;
