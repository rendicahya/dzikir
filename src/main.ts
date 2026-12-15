import { mount } from 'svelte';
import '@fontsource-variable/plus-jakarta-sans';
import './app.css';
import App from './App.svelte';
import { initAnalytics } from './lib/analytics.svelte';

initAnalytics();

export default mount(App, { target: document.getElementById('app')! });
