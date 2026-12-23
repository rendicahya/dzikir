/** Running as an installed app rather than in a browser tab. */
export const standalone =
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** iPhone or iPad; recent iPads call themselves Macs, but Macs have no touch screen. */
export const ios =
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
