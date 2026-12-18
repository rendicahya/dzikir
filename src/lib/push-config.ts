/**
 * Push reminder settings shared by the app and the Worker (worker/).
 * The VAPID private key is a Worker secret, never in the repository.
 * If PUSH_API changes, change the same constant in public/push-sw.js too.
 */
export const PUSH_API = 'https://dzikir-push.rendicahya.workers.dev';
export const VAPID_PUBLIC_KEY = 'BCu62wIAe7d0WRzh8XKH-bguUcgEaaOLVehSzlOEOywqMRm-Mek4EscMhr0C1Bp5YGQln1P3d5g-ey7NW8SYMYE';
export const APP_URL = 'https://rendicahya.github.io/dzikir/';
export const APP_ORIGIN = 'https://rendicahya.github.io';
