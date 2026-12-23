// Blood's own compiler as WebAssembly. `checker/abi.blood` says what each call takes and gives.
const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** How long one test may run, in milliseconds. */
const LIMIT = 5000n;

export class Compiler {
	#blood;
	#handle;

	/**
	 * @param {Uint8Array} wasm
	 * @param {[path: string, bytes: Uint8Array][]} library The standard library, as the toolchain ships it.
	 */
	static async open(wasm, library) {
		const module = await WebAssembly.compile(wasm);
		let memory;
		const host = {
			blood_clock_ns: (clock) => BigInt(Math.round((clock === 0 ? performance.timeOrigin + performance.now() : performance.now()) * 1000)) * 1000n,
			getentropy(at, size) {
				crypto.getRandomValues(new Uint8Array(memory.buffer, at >>> 0, Number(size)));
				return 0;
			},
			// Division of 128-bit numbers, which clang leaves to a library that isn't linked here.
			__udivti3(out, low, high, byLow, byHigh) {
				const wide = (h, l) => (BigInt.asUintN(64, h) << 64n) | BigInt.asUintN(64, l);
				const result = wide(high, low) / wide(byHigh, byLow);
				new BigUint64Array(memory.buffer, out >>> 0, 2).set([BigInt.asUintN(64, result), result >> 64n]);
			}
		};
		// The compiler can also do things to files and processes. A check never asks for those.
		const missing = (name) => () => {
			throw Error(`The compiler asked for ${name}, which a page doesn't have.`);
		};
		const env = Object.fromEntries(WebAssembly.Module.imports(module).map(({ name }) => [name, host[name] ?? missing(name)]));
		const { exports } = await WebAssembly.instantiate(module, { env });
		memory = exports.memory;
		return new Compiler(exports, library);
	}

	constructor(exports, library) {
		this.#blood = exports;
		exports.__wasm_call_ctors?.();
		this.#handle = exports.bl_new();
		if (!this.#handle) throw Error("The compiler didn't start.");
		for (const [path, bytes] of library) this.#call('bl_put', [encoder.encode(path), bytes]);
		this.#call('bl_open', [new Uint8Array()]);
	}

	/**
	 * Checks every definition, then runs the tests.
	 * @returns {{ ok: boolean, diagnostics: string[], receipt?: object }} What `blood --json check`
	 * answers, with the answer of `blood --json test` in `receipt`.
	 */
	judge(code, tests) {
		this.#call('bl_judge', [encoder.encode(code), encoder.encode(tests)], LIMIT);
		return JSON.parse(this.#answer());
	}

	#call(name, texts, ...rest) {
		const held = texts.map((bytes) => this.#place(bytes));
		const code = this.#blood[name](this.#handle, ...held.flat(), ...rest);
		held.forEach((place) => this.#free(place));
		if (code !== 0) throw Error(`The compiler stopped at ${name}: ${this.#answer()}`);
	}

	#answer() {
		const size = Number(this.#blood.bl_result(this.#handle, 0, 0));
		const place = this.#place(new Uint8Array(size));
		this.#blood.bl_result(this.#handle, ...place);
		const text = decoder.decode(new Uint8Array(this.#blood.memory.buffer, ...place));
		this.#free(place);
		return text;
	}

	#place(bytes) {
		const at = this.#blood.blood_alloc(Math.max(bytes.length, 1), 16) >>> 0;
		if (!at) throw RangeError('The compiler ran out of memory.');
		new Uint8Array(this.#blood.memory.buffer, at, bytes.length).set(bytes);
		return [at, bytes.length];
	}

	#free([at, size]) {
		this.#blood.blood_free(at, Math.max(size, 1));
	}
}
