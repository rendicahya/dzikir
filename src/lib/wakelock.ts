export const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

/**
 * Keeps the screen on until the returned function is called. The browser
 * drops the lock whenever the page is hidden, so it is taken again on return.
 */
export function holdScreen(): () => void {
  if (!wakeLockSupported) return () => {};

  let sentinel: WakeLockSentinel | null = null;
  let active = true;

  async function acquire() {
    if (!active || document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return;
    try {
      sentinel = await navigator.wakeLock.request('screen');
      if (!active) sentinel.release().catch(() => {});
    } catch {
      /* refused (battery saver, no user activation yet); try again on the next visibility change */
    }
  }

  document.addEventListener('visibilitychange', acquire);
  document.addEventListener('pointerdown', acquire);
  acquire();

  return () => {
    active = false;
    document.removeEventListener('visibilitychange', acquire);
    document.removeEventListener('pointerdown', acquire);
    sentinel?.release().catch(() => {});
    sentinel = null;
  };
}
