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
  import { Play, Pause, LoaderCircle } from '@lucide/svelte';

  interface Props {
    /** Clip names in public/audio/, without extension, played in order. */
    clips: string[];
    /** Reading title, shown on the lock screen / media notification. */
    title: string;
    album: string;
  }

  let { clips, title, album }: Props = $props();

  const RECITER = 'Mishary Rashid Alafasy';
  const base = import.meta.env.BASE_URL;
  const audio = new Audio();
  audio.preload = 'auto';

  let clip = $state(0);
  let playing = $state(false);
  let loading = $state(false);
  let failed = $state(false);
  let fraction = $state(0); // position within the current clip, 0–1
  let token = 0; // invalidates stale loads when the user toggles quickly

  const progress = $derived((clip + fraction) / clips.length);

  async function playClip(i: number) {
    const mine = ++token;
    clip = i;
    fraction = 0;
    loading = true;
    failed = false;
    try {
      const src = await load(`${base}audio/${clips[i]}.mp3`);
      if (mine !== token) return;
      if (audio.src !== src) audio.src = src;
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
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  });
</script>

<div class="player" class:playing>
  <button
    class="toggle"
    onclick={toggle}
    aria-label={playing || loading ? 'Jeda bacaan' : 'Putar bacaan'}
    title={playing || loading ? 'Jeda' : 'Putar bacaan'}
  >
    {#if loading}
      <LoaderCircle size={18} strokeWidth={2.4} class="spin" />
    {:else if playing}
      <Pause size={18} strokeWidth={2.4} fill="currentColor" />
    {:else}
      <Play size={18} strokeWidth={2.4} fill="currentColor" style="margin-left: 2px" />
    {/if}
  </button>
  <div class="body">
    <div class="label">
      <span class="what">{failed ? 'Audio gagal dimuat' : 'Dengarkan bacaan'}</span>
      <span class="who">{RECITER}</span>
    </div>
    <div class="track" aria-hidden="true">
      <div class="fill" style="transform: scaleX({progress})"></div>
    </div>
  </div>
</div>

<style>
  .player {
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 360px;
    margin: 0 auto 26px;
    padding: 8px 14px 8px 8px;
    border-radius: 999px;
    background: var(--surface-sunk);
    border: 1px solid var(--line);
  }

  .toggle {
    flex: none;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 0;
    border-radius: 50%;
    background: var(--accent);
    color: var(--on-accent);
    cursor: pointer;
    touch-action: manipulation;
    transition: transform 0.12s var(--ease);
  }

  .toggle:active {
    transform: scale(0.92);
  }

  .body {
    flex: 1;
    min-width: 0;
  }

  .label {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
    font-size: 0.78rem;
    white-space: nowrap;
  }

  .what {
    font-weight: 600;
    color: var(--text);
  }

  .who {
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--text-faint);
    font-size: 0.72rem;
  }

  .track {
    height: 3px;
    border-radius: 3px;
    background: var(--line);
    overflow: hidden;
  }

  .fill {
    height: 100%;
    background: var(--accent);
    transform-origin: left;
    transition: transform 0.25s linear;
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
