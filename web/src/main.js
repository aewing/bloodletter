import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/newsreader';
import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { desktop } from './lib/desk.js';

mount(App, { target: document.getElementById('app') });

// The website works without a connection after the first visit.
if (!desktop && import.meta.env.PROD) navigator.serviceWorker?.register('./offline.js').catch(console.warn);
