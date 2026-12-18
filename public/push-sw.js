// Loaded into the service worker through workbox.importScripts (vite.config.ts).
// Must match PUSH_API in src/lib/push-config.ts.
const PUSH_API = 'https://dzikir-push.rendicahya.workers.dev';

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'Dzikir Pagi & Petang', {
      body: data.body || '',
      tag: data.tag || 'dzikir',
      // Today's reminder reuses yesterday's tag; without this it would replace an unread one silently.
      renotify: true,
      icon: 'icon-192.png',
      lang: 'id',
      data: { url: data.url || self.registration.scope },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || './', self.registration.scope).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((client) => client.url.startsWith(self.registration.scope));
      if (!open) return self.clients.openWindow(url);
      // Open the session the reminder is for in the window that is already there.
      try {
        const moved = await open.navigate(url);
        return (moved ?? open).focus();
      } catch {
        return open.focus();
      }
    })(),
  );
});

// Browsers sometimes replace a push subscription; register the new one so reminders keep coming.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const options = event.oldSubscription?.options;
      const subscription =
        event.newSubscription || (options ? await self.registration.pushManager.subscribe(options) : null);
      if (!subscription) return;
      await fetch(`${PUSH_API}/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription, replaces: event.oldSubscription?.endpoint }),
      });
    })(),
  );
});
