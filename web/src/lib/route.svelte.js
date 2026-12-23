// The page is in the address after `#`, so back, forward and links work with no server.
const read = () => {
	const [view = '', id = '', part = ''] = location.hash.replace(/^#\/?/, '').split('/');
	return { view: ['manual', 'about'].includes(view) ? view : 'learn', id: decodeURIComponent(id), part: decodeURIComponent(part) };
};

let current = $state(read());
addEventListener('hashchange', () => (current = read()));

export const route = {
	get view() { return current.view; },
	get id() { return current.id; },
	/** The place on the page. */
	get part() { return current.part; }
};
export const link = (view, id = '', part = '') => `#/${[view, id, part].filter(Boolean).map(encodeURIComponent).join('/')}`;
