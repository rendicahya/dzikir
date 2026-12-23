import { ios, standalone } from './platform';

/**
 * Installing the app to the home screen. Chromium browsers hand over a prompt
 * to show; iPhone and iPad have none, so there the steps are explained instead.
 */

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISSED_KEY = 'dzikir:install-dismissed';
/** After being waved away, the invitation on the home screen stays quiet this long. */
const QUIET_MS = 30 * 24 * 60 * 60 * 1000;

function dismissedRecently() {
  try {
    return Date.now() - Number(localStorage.getItem(DISMISSED_KEY) ?? 0) < QUIET_MS;
  } catch {
    return false;
  }
}

let prompt = $state.raw<InstallPromptEvent | null>(null);
let dismissed = $state(dismissedRecently());
let guide = $state(false);

export const install = {
  /** Can be installed from here, one way or the other. */
  get available() {
    return !standalone && (ios || prompt !== null);
  },
  /** Whether to invite on the home screen. */
  get invite() {
    return this.available && !dismissed;
  },
  /** The iPhone/iPad steps are open. */
  get guide() {
    return guide;
  },
};

export function initInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // the app shows its own invitation
    prompt = e as InstallPromptEvent;
  });
  window.addEventListener('appinstalled', () => (prompt = null));
}

export function dismissInstall() {
  dismissed = true;
  try {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
  } catch {
    /* storage blocked; it just asks again next time */
  }
}

export async function requestInstall() {
  if (!prompt) {
    guide = true;
    return;
  }
  const event = prompt;
  prompt = null; // a prompt can be shown only once
  await event.prompt();
  if ((await event.userChoice).outcome === 'dismissed') dismissInstall();
}

export const closeGuide = () => (guide = false);
