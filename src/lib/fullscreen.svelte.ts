export const fullscreen = $state({
  supported: typeof document !== 'undefined' && document.fullscreenEnabled === true,
  active: !!document.fullscreenElement,
});

document.addEventListener('fullscreenchange', () => {
  fullscreen.active = !!document.fullscreenElement;
});

export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    /* user agent refused; nothing to do */
  }
}
