import { PUSH_API, VAPID_PUBLIC_KEY } from './push-config';
import { dayEnd, doneOn, loadHistory } from './history';
import { settings } from './settings.svelte';
import { ios, standalone } from './platform';
import type { Session } from './types';

/**
 * Daily reminders as push notifications, sent by the Worker in worker/ at the
 * times picked in the settings. The Worker keeps the times in UTC, so they are
 * sent again whenever they or the device's UTC offset change.
 *
 * A session already read today gets no reminder. The Worker has to be told, as
 * browsers insist that every push that arrives is shown.
 */

export type PushStatus = 'loading' | 'unsupported' | 'needs-install' | 'denied' | 'off' | 'on';

const SYNCED_KEY = 'dzikir:push-synced';
const DONE_KEY = 'dzikir:push-done';

const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const push = $state({
  // On iPhone and iPad, push only works once the app is on the Home Screen.
  status: (supported ? 'loading' : ios && !standalone ? 'needs-install' : 'unsupported') as PushStatus,
  busy: false,
  error: '',
});

/** HH:MM local time today as minutes after midnight UTC. */
function utcMinute(time: string): number {
  const [h, m] = time.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

const currentTimes = () => ({ pagi: utcMinute(settings.reminderPagi), petang: utcMinute(settings.reminderPetang) });
const signature = (t: { pagi: number; petang: number }) => `${t.pagi},${t.petang}`;

function remember(value: string | null) {
  try {
    if (value === null) localStorage.removeItem(SYNCED_KEY);
    else localStorage.setItem(SYNCED_KEY, value);
  } catch {
    /* storage blocked; times are just sent again next time */
  }
}

async function postSubscribe(subscription: PushSubscription, confirm = false) {
  const times = currentTimes();
  const res = await fetch(`${PUSH_API}/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription, ...times, confirm }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  remember(signature(times));
}

const subscription = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();

/** Reads the current state; sends the times again if they changed while the app was closed. */
export function initPush() {
  if (!supported) return;
  // No service worker under `npm run dev`, so the status stays 'loading' (hidden).
  navigator.serviceWorker.ready.then(async (registration) => {
    const sub = await registration.pushManager.getSubscription();
    push.status = sub ? 'on' : Notification.permission === 'denied' ? 'denied' : 'off';
    if (sub) {
      syncTimes();
      syncDone();
    }
  });
  // A session finished offline is reported once there is a connection.
  window.addEventListener('online', () => syncDone());
}

/** Sends the reminder times to the Worker if they differ from what it last received. */
export async function syncTimes() {
  if (push.status !== 'on') return;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(SYNCED_KEY);
  } catch {
    /* treat as not synced */
  }
  if (stored === signature(currentTimes())) return;
  try {
    const sub = await subscription();
    if (!sub) {
      push.status = 'off';
      return;
    }
    await postSubscribe(sub);
    push.error = '';
  } catch {
    push.error = 'Jam pengingat belum tersimpan. Akan dicoba lagi saat online.';
  }
}

/** Tells the Worker which sessions were read today, so it skips their reminders until the day is over. */
async function syncDone() {
  if (push.status !== 'on') return;
  const now = new Date();
  const history = loadHistory();
  const until = (s: Session) => (doneOn(history[s], now) ? dayEnd(now).getTime() : null);
  const done = { pagi: until('pagi'), petang: until('petang') };
  if (done.pagi === null && done.petang === null) return;
  try {
    const sub = await subscription();
    if (!sub) return;
    const body = JSON.stringify({ endpoint: sub.endpoint, ...done });
    if (localStorage.getItem(DONE_KEY) === body) return;
    const res = await fetch(`${PUSH_API}/done`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      // The app is often closed right after the last reading.
      keepalive: true,
    });
    if (res.ok) localStorage.setItem(DONE_KEY, body);
  } catch {
    /* offline or storage blocked; tried again when online or on the next start */
  }
}

/** Called when a session is finished: cancels today's reminder and clears one already on screen. */
export async function sessionRead(session: Session) {
  if (!supported) return;
  syncDone();
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const shown = await registration?.getNotifications({ tag: `dzikir-${session}` });
    shown?.forEach((n) => n.close());
  } catch {
    /* only tidying up */
  }
}

function applicationServerKey() {
  const base64 = VAPID_PUBLIC_KEY.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

export async function enablePush() {
  push.busy = true;
  push.error = '';
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      push.status = permission === 'denied' ? 'denied' : 'off';
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    const sub = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey(),
    });
    try {
      await postSubscribe(sub, true);
    } catch (error) {
      await sub.unsubscribe();
      throw error;
    }
    push.status = 'on';
    syncDone();
  } catch {
    push.error = 'Gagal mengaktifkan notifikasi. Pastikan sedang online, lalu coba lagi.';
  } finally {
    push.busy = false;
  }
}

export async function disablePush() {
  push.busy = true;
  push.error = '';
  try {
    const sub = await subscription();
    if (sub) {
      // If the Worker cannot be reached, the dead subscription is dropped on the next send.
      fetch(`${PUSH_API}/unsubscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
      await sub.unsubscribe();
    }
    remember(null);
    push.status = 'off';
  } catch {
    push.error = 'Gagal mematikan notifikasi. Coba lagi.';
  } finally {
    push.busy = false;
  }
}
