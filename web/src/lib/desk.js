// The desktop app serves this same interface and says so in the page. There, Blood itself keeps the
// progress and checks the code.

export const desktop = document.querySelector('meta[name="host"]').content === 'desktop';

/** Asks the desktop app: a question, or a change when there is a `body`. */
export async function ask(what, body, options) {
	const reply = await fetch(`./api/${what}`, body && { method: 'POST', body: JSON.stringify(body), ...options });
	if (reply.status === 204) return;
	const answer = await reply.json().catch(() => ({ error: `The app answered with an error (${reply.status}).` }));
	if (answer.error) throw Error(answer.error);
	return answer;
}
