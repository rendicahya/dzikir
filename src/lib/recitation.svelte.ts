/**
 * Plays the recitation of the reading on screen.
 *
 * One audio element serves the whole app: browsers only let an element start
 * by itself once the user has started it, so the listening mode can move on to
 * the next reading (also with the screen locked) only by reusing it.
 */

export interface Track {
  /** Identifies the reading, so opening the same one twice does not interrupt it. */
  key: string;
  /** Clip names in public/audio/, without extension, played in order. */
  clips: string[];
  /** Reading title and session, shown on the lock screen / media notification. */
  title: string;
  album: string;
}

interface Handlers {
  /** The last clip has played to its end. */
  onfinish: () => void;
  /** Next / previous track on the lock screen or headset. */
  onnext: () => void;
  onprev: () => void;
}

const base = import.meta.env.BASE_URL;
const audio = new Audio();
audio.preload = 'auto';

// Clips are fetched once and played from blob URLs: this sidesteps HTTP range
// requests, which the offline service-worker cache does not answer.
const blobs = new Map<string, Promise<string>>();

function load(clip: string): Promise<string> {
  let p = blobs.get(clip);
  if (!p) {
    p = fetch(`${base}audio/${clip}.mp3`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.blob();
      })
      .then((b) => URL.createObjectURL(b));
    p.catch(() => blobs.delete(clip));
    blobs.set(clip, p);
  }
  return p;
}

let track = $state.raw<Track | null>(null);
let clip = $state(0);
let playing = $state(false);
let loading = $state(false);
let failed = $state(false);
let fraction = $state(0); // position within the current clip, 0–1
let time = $state(0); // seconds into the current clip, updated every frame while playing

let token = 0; // invalidates stale loads when the user toggles quickly
let frame = 0;
let loaded: string | null = null; // which clip the element holds
let handlers: Handlers | null = null;

export const recitation = {
  get playing() {
    return playing;
  },
  get loading() {
    return loading;
  },
  get failed() {
    return failed;
  },
  /** How far through all the clips, 0–1. */
  get progress() {
    return track ? (clip + fraction) / track.clips.length : 0;
  },
  /** Playback position while a recitation is under way (playing or paused mid-way), else null. */
  get position() {
    return playing || loading || (fraction > 0 && fraction < 1) ? { clip, time } : null;
  },
};

/** Fetches clips ahead of time, so the next one can start without a gap. */
export function preload(clips: string[]) {
  for (const c of clips) load(c).catch(() => {});
}

/** Makes `next` the current reading, stopping any other. Returns whether it changed. */
export function openTrack(next: Track | null): boolean {
  if (next?.key === track?.key) return false;
  stop();
  track = next;
  return true;
}

export function stop() {
  token++;
  cancelAnimationFrame(frame);
  audio.pause();
  clip = 0;
  fraction = 0;
  time = 0;
  loading = false;
  playing = false;
  failed = false;
}

/** Connects the page showing the reading; returns the disconnect. */
export function connect(h: Handlers): () => void {
  handlers = h;
  return () => {
    if (handlers !== h) return;
    handlers = null;
    openTrack(null);
  };
}

/** Plays from `at` seconds into clip `i`. */
export async function playFrom(i = 0, at = 0) {
  if (!track) return;
  const name = track.clips[i];
  const mine = ++token;
  clip = i;
  time = at;
  failed = false;
  try {
    if (loaded !== name) {
      fraction = 0;
      loading = true;
      const src = await load(name);
      if (mine !== token) return;
      audio.src = src;
      loaded = name;
    }
    if (audio.readyState < 1 && at > 0) {
      await new Promise((r) => audio.addEventListener('loadedmetadata', r, { once: true }));
      if (mine !== token) return;
    }
    if (audio.readyState >= 1) {
      audio.currentTime = at;
      fraction = at / audio.duration || 0;
    }
    await audio.play();
  } catch {
    if (mine === token) {
      failed = true;
      playing = false;
    }
  } finally {
    if (mine === token) loading = false;
  }
}

export function toggle() {
  if (playing || loading) {
    token++;
    loading = false;
    audio.pause();
  } else if (track && loaded === track.clips[clip] && fraction > 0 && fraction < 1) {
    audio.play().catch(() => (failed = true));
  } else {
    playFrom(clip);
  }
}

// timeupdate fires only ~4 times a second; follow the audio per frame so highlights land on time.
function follow() {
  cancelAnimationFrame(frame);
  if (audio.paused) return;
  time = audio.currentTime;
  frame = requestAnimationFrame(follow);
}

audio.onplay = () => {
  playing = true;
  setMediaSession();
  follow();
};
audio.onpause = () => (playing = false);
audio.ontimeupdate = () => {
  // Ignore the last update of a clip that has since been closed.
  if (track && loaded === track.clips[clip] && !audio.paused && audio.duration) fraction = audio.currentTime / audio.duration;
};
audio.onended = () => {
  if (!track) return;
  if (clip + 1 < track.clips.length) {
    playFrom(clip + 1);
    return;
  }
  playing = false;
  clip = 0;
  fraction = 0;
  time = 0;
  handlers?.onfinish();
};

/** Who recites a clip: hm* are the Hisnul Muslim recordings, the rest are verses. */
const reciter = (name: string) => (name.startsWith('hm') ? 'Audio Hisnul Muslim' : 'Mishary Rashid Alafasy');

function setMediaSession() {
  if (!track || !('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: reciter(track.clips[clip]),
    album: track.album,
    artwork: [{ src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png' }],
  });
  const actions: [MediaSessionAction, () => void][] = [
    ['play', toggle],
    ['pause', () => audio.pause()],
    ['nexttrack', () => handlers?.onnext()],
    ['previoustrack', () => handlers?.onprev()],
  ];
  for (const [action, run] of actions) navigator.mediaSession.setActionHandler(action, run);
}
