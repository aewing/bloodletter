// The rules, lessons and Markdown, written in Blood. `pkg/web` says what each call takes and gives.
const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** @param {any} blood The exports of `study.wasm`. */
export function openStudy(blood) {
	blood.__wasm_call_ctors?.();

	function call(name, ...args) {
		const texts = [];
		const passed = args.flatMap((arg) => {
			if (typeof arg !== 'string') return [arg];
			const bytes = encoder.encode(arg);
			const at = allocate(bytes.length);
			new Uint8Array(blood.memory.buffer, at, bytes.length).set(bytes);
			texts.push([at, bytes.length]);
			return [at, bytes.length];
		});
		const handle = blood[name](...passed);
		for (const [at, size] of texts) blood.blood_free(at, Math.max(size, 1));
		const size = blood.study_len(handle) >>> 0;
		const at = allocate(size);
		blood.study_take(handle, at, size);
		const text = decoder.decode(new Uint8Array(blood.memory.buffer, at, size));
		blood.blood_free(at, Math.max(size, 1));
		blood.study_drop(handle);
		return text;
	}

	function allocate(size) {
		const at = blood.blood_alloc(Math.max(size, 1), 16) >>> 0;
		if (!at) throw new RangeError('Out of memory');
		return at;
	}

	const course = (progress, day) => JSON.parse(call('study_course', progress, day));
	const record = (progress, event, day, version) => JSON.parse(call('study_record', progress, JSON.stringify(event), day, version));
	/** What the compiler's answers mean for the learner. */
	function verdict({ receipt, ...check }) {
		const read = JSON.parse(call('study_verdict', JSON.stringify(check), receipt ? JSON.stringify(receipt) : ''));
		if (read.error) throw Error(read.error);
		return read;
	}
	/** What to say when `code` passes without what the exercise is about, or nothing. */
	const sidestepped = (exercise, code) => call('study_sidestepped', exercise, code);
	/** Browsers may break a line after a hyphen, even in `->`. Short code without spaces stays in one piece. */
	const html = (markdown) => call('study_html', markdown).replace(/<code>(?=[^<\s]{1,24}<\/code>)/g, '<code class="whole">');

	return { course, record, verdict, sidestepped, html };
}
