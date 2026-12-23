import { mount } from 'svelte';
import '@fontsource-variable/plus-jakarta-sans';
// Alternative Arabic typefaces; a file is only fetched once its family is in use.
import '@fontsource/amiri/arabic-400.css';
import '@fontsource/scheherazade-new/arabic-400.css';
import '@fontsource/noto-naskh-arabic/arabic-400.css';
import './app.css';
import App from './App.svelte';
import { initAnalytics } from './lib/analytics.svelte';
import { initPush } from './lib/push.svelte';
import { initInstall } from './lib/install.svelte';

initAnalytics();
initPush();
initInstall();

export default mount(App, { target: document.getElementById('app')! });
