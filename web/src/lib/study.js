import url from '../generated/study.wasm?url';
import { openStudy } from './study-module.js';

const { instance } = await WebAssembly.instantiateStreaming(fetch(url), {});
export const { course, record, verdict, sidestepped, html } = openStudy(instance.exports);
