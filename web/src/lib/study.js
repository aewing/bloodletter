// The rules, lessons and Markdown, written in Blood. `pkg/web` says what each call takes and gives.
import url from '../generated/study.wasm?url';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const { instance } = await WebAssembly.instantiateStreaming(fetch(url), {});
const blood = /** @type {any} */ (instance.exports);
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

export const course = (progress, day) => JSON.parse(call('study_course', progress, day));
export const record = (progress, event, day, version) => JSON.parse(call('study_record', progress, JSON.stringify(event), day, version));
export const html = (markdown) => call('study_html', markdown);
