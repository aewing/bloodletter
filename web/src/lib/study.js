import url from '../generated/study.wasm?url';
import { openStudy } from './study-module.js';

const { instance } = await WebAssembly.instantiateStreaming(fetch(url), {});
export const { course, record, verdict, html } = openStudy(instance.exports);
