import '@fontsource-variable/inter';
import './styles/tokens.css';
import './styles/base.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { applyTheme } from './lib/theme.svelte';
import { markDocument } from './lib/i18n/index.svelte';
import { app } from './lib/state.svelte';

applyTheme(); // best guess from localStorage until IndexedDB settings load
markDocument();

// Paint right away; pages render once saved data has loaded (see App.svelte).
void app.init();
mount(App, { target: document.getElementById('app')! });
