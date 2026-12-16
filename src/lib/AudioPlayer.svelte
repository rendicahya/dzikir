<script module lang="ts">
  // Clips are fetched once and played from blob URLs: this sidesteps HTTP range
  // requests, which the offline service-worker cache does not answer.
  const blobs = new Map<string, Promise<string>>();

  function load(url: string): Promise<string> {
    let p = blobs.get(url);
    if (!p) {
      p = fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.blob();
        })
        .then((b) => URL.createObjectURL(b));
      p.catch(() => blobs.delete(url));
      blobs.set(url, p);
    }
    return p;
  }
</script>

<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Play, Pause, LoaderCircle, RotateCw } from '@lucide/svelte';

  interface Props {
    /** Clip names in public/audio/, without extension, played in order. */
    clips: string[];
    /** Reading title, shown on the lock screen / media notification. */
    title: string;
    album: string;
    /** Playback position while a recitation is under way (playing or paused mid-way), else null. */
    onposition?: (pos: { clip: number; time: number } | null) => void;
  }

  let { clips, title, album, onposition }: Props = $props();

  const RECITER = 'Mishary Rashid Alafasy';
  const base = import.meta.env.BASE_URL;
  const audio = new Audio();
  audio.preload = 'auto';

  let clip = $state(0);
  let playing = $state(false);
  let loading = $state(false);
  let failed = $state(false);
  let fraction = $state(0); // position within the current clip, 0–1
  let time = $state(0); // seconds into the current clip, updated every frame while playing
  let token = 0; // invalidates stale loads when the user toggles quickly
  let frame = 0;

  const progress = $derived((clip + fraction) / clips.length);
  const active = $derived(playing || loading || (fraction > 0 && fraction < 1));

  $effect(() => {
    onposition?.(active ? { clip, time } : null);
  });

  // timeupdate fires only ~4 times a second; follow the audio per frame so highlights land on time.
  function follow() {
    cancelAnimationFrame(frame);
    if (audio.paused) return;
    time = audio.currentTime;
    frame = requestAnimationFrame(follow);
  }

  let loaded = -1; // which clip audio.src currently holds

  /** Jumps to `at` seconds into clip `i` and plays from there. */
  export function seek(i: number, at: number) {
    if (i === loaded && !loading && !failed && audio.duration) {
      token++;
      clip = i;
      audio.currentTime = at;
      time = at;
      fraction = at / audio.duration;
      if (audio.paused) audio.play().catch(() => (failed = true));
      return;
    }
    playClip(i, at);
  }

  async function playClip(i: number, at = 0) {
    const mine = ++token;
    clip = i;
    fraction = 0;
    time = at;
    loading = true;
    failed = false;
    try {
      const src = await load(`${base}audio/${clips[i]}.mp3`);
      if (mine !== token) return;
      if (audio.src !== src) audio.src = src;
      loaded = i;
      if (at > 0) {
        if (audio.readyState < 1) await new Promise((r) => audio.addEventListener('loadedmetadata', r, { once: true }));
        if (mine !== token) return;
        audio.currentTime = at;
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

  function toggle() {
    if (playing || loading) {
      token++;
      loading = false;
      audio.pause();
      return;
    }
    if (audio.src && fraction > 0 && fraction < 1) audio.play().catch(() => (failed = true));
    else playClip(clip);
  }

  audio.onplay = () => {
    playing = true;
    setMediaSession();
    follow();
  };
  audio.onpause = () => (playing = false);
  audio.ontimeupdate = () => {
    if (audio.duration) fraction = audio.currentTime / audio.duration;
  };
  audio.onended = () => {
    if (clip + 1 < clips.length) playClip(clip + 1);
    else {
      playing = false;
      clip = 0;
      fraction = 0;
    }
  };

  function setMediaSession() {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist: RECITER,
      album,
      artwork: [{ src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png' }],
    });
    navigator.mediaSession.setActionHandler('play', () => audio.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
  }

  onDestroy(() => {
    token++;
    cancelAnimationFrame(frame);
    onposition?.(null);
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  });
</script>

<div class="player">
  <!-- Progress ring around the button: circumference of r=21 is ~131.95. -->
  <svg class="ring" viewBox="0 0 48 48" aria-hidden="true">
    <circle class="ring-track" cx="24" cy="24" r="21" />
    <circle class="ring-fill" cx="24" cy="24" r="21" style="stroke-dashoffset: {131.95 * (1 - progress)}" />
  </svg>
  <button
    class="toggle"
    class:failed
    onclick={toggle}
    aria-label={failed ? 'Audio gagal dimuat, coba lagi' : playing || loading ? 'Jeda bacaan' : 'Putar bacaan'}
    title={failed ? 'Audio gagal dimuat, coba lagi' : playing || loading ? 'Jeda' : 'Putar bacaan'}
  >
    {#if loading}
      <LoaderCircle size={18} strokeWidth={2.4} class="spin" />
    {:else if failed}
      <RotateCw size={18} strokeWidth={2.4} />
    {:else if playing}
      <Pause size={18} strokeWidth={2.4} fill="currentColor" />
    {:else}
      <Play size={18} strokeWidth={2.4} fill="currentColor" style="margin-left: 2px" />
    {/if}
  </button>
</div>

<style>
  .player {
    position: relative;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    margin: 0 0 18px auto;
  }

  .ring {
    position: absolute;
    inset: 0;
    transform: rotate(-90deg);
  }

  .ring circle {
    fill: none;
    stroke-width: 2.5;
  }

  .ring-track {
    stroke: var(--line);
  }

  .ring-fill {
    stroke: var(--accent);
    stroke-linecap: round;
    stroke-dasharray: 131.95;
    transition: stroke-dashoffset 0.25s linear;
  }

  .toggle {
    position: relative;
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border: 0;
    border-radius: 50%;
    background: var(--accent);
    color: var(--on-accent);
    cursor: pointer;
    touch-action: manipulation;
    transition: transform 0.12s var(--ease);
  }

  .toggle.failed {
    background: var(--text-faint);
  }

  .toggle:active {
    transform: scale(0.92);
  }

  :global(.spin) {
    animation: spin 0.9s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
