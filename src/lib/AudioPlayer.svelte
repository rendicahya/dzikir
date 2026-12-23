<script lang="ts">
  import { Play, Pause, LoaderCircle, RotateCw } from '@lucide/svelte';
  import { recitation, toggle } from './recitation.svelte';
</script>

<div class="player">
  <!-- Progress ring around the button: circumference of r=21 is ~131.95. -->
  <svg class="ring" viewBox="0 0 48 48" aria-hidden="true">
    <circle class="ring-track" cx="24" cy="24" r="21" />
    <circle class="ring-fill" cx="24" cy="24" r="21" style="stroke-dashoffset: {131.95 * (1 - recitation.progress)}" />
  </svg>
  <button
    class="toggle"
    class:failed={recitation.failed}
    onclick={toggle}
    aria-label={recitation.failed ? 'Audio gagal dimuat, coba lagi' : recitation.playing || recitation.loading ? 'Jeda bacaan' : 'Putar bacaan'}
    title={recitation.failed ? 'Audio gagal dimuat, coba lagi' : recitation.playing || recitation.loading ? 'Jeda' : 'Putar bacaan'}
  >
    {#if recitation.loading}
      <LoaderCircle size={18} strokeWidth={2.4} class="spin" />
    {:else if recitation.failed}
      <RotateCw size={18} strokeWidth={2.4} />
    {:else if recitation.playing}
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
