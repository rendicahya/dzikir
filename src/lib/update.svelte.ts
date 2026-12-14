/// <reference types="vite-plugin-pwa/vanillajs" />
import { registerSW } from 'virtual:pwa-register';

/** How often to ask the server whether a new version has been deployed. */
const CHECK_EVERY_MS = 10_000;

export const update = $state({ available: false, applying: false });

let applySW: ((reload?: boolean) => Promise<void>) | undefined;

if ('serviceWorker' in navigator) {
  applySW = registerSW({
    onNeedRefresh() {
      update.available = true;
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => {
        if (document.visibilityState !== 'visible' || !navigator.onLine || registration.installing) return;
        registration.update().catch(() => {});
      };
      setInterval(check, CHECK_EVERY_MS);
      document.addEventListener('visibilitychange', check);
    },
  });
}

/** Activates the waiting service worker and reloads into the new version. */
export function applyUpdate() {
  if (update.applying) return;
  update.applying = true;
  // The worker reloads the page once it takes control; a page it never controlled (first visit) gets no
  // such signal, so reload anyway shortly after.
  applySW?.(true);
  setTimeout(() => location.reload(), applySW ? 3000 : 0);
}
