import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/newsreader';
import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { update } from './lib/update.svelte.js';

mount(App, { target: document.getElementById('app') });

// The website works without a connection after the first visit.
update.watch().catch(console.warn);
