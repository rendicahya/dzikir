import { mount } from 'svelte';
import '@fontsource-variable/plus-jakarta-sans';
import './app.css';
import App from './App.svelte';
import { initAnalytics } from './lib/analytics.svelte';
import { initPush } from './lib/push.svelte';

initAnalytics();
initPush();

export default mount(App, { target: document.getElementById('app')! });
