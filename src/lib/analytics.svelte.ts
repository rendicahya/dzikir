import { route } from './router.svelte';

/**
 * Google Analytics 4, production builds only.
 *
 * gtag.js always sends one page view on load by itself (it ignores
 * send_page_view: false for this property), using the plain URL without the
 * hash. After that, each screen change of the hash router is sent by hand, with
 * the hash turned into a path (#/pagi/3 → /dzikir/pagi/3) so reports can tell
 * readings apart. If gtag.js cannot load (offline), calls just queue up.
 */
const GA_ID = 'G-GTT8F67J0P';

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: Gtag;
  }
}

function pageFields() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const hashPath = location.hash.replace(/^#\/?/, '').replace(/\/$/, '');
  return { page_location: `${location.origin}${base}/${hashPath}`, page_title: document.title };
}

export function initAnalytics() {
  if (!import.meta.env.PROD) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js expects the arguments object itself, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);

  let first = true;
  $effect.root(() => {
    $effect(() => {
      // Read the route so the effect reruns on every screen change.
      void route.session;
      void route.index;
      void route.page;
      const fields = pageFields();
      // Later automatic events (scroll, clicks) should carry the current screen.
      window.gtag('set', fields);
      if (first) first = false;
      else window.gtag('event', 'page_view', fields);
    });
  });
}
