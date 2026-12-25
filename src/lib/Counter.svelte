<script lang="ts">
  import { fly } from 'svelte/transition';
  import { Check, ChevronsRight, RotateCcw } from '@lucide/svelte';

  interface Props {
    count: number;
    target: number;
    onincrement: () => void;
    onreset: () => void;
    /** Marks the count complete at once, for readers who keep count themselves. */
    onskip?: () => void;
  }

  let { count, target, onincrement, onreset, onskip }: Props = $props();

  const R = 30;
  const C = 2 * Math.PI * R;
  let done = $derived(count >= target);
  let offset = $derived(C * (1 - Math.min(count, target) / target));
</script>

<div class="counter">
  <button
    class="dial"
    class:done
    onclick={onincrement}
    aria-label={done ? `Selesai, ${target} kali` : `Hitung bacaan, ${count} dari ${target}`}
  >
    <svg viewBox="0 0 72 72" aria-hidden="true">
      <circle class="track" cx="36" cy="36" r={R} />
      <circle class="bar" cx="36" cy="36" r={R} stroke-dasharray={C} stroke-dashoffset={offset} />
    </svg>
    <span class="value" aria-live="polite">
      {#if done}
        <span class="check" in:fly={{ y: 6, duration: 200 }}><Check size={26} strokeWidth={2.6} /></span>
      {:else}
        {#key count}
          <span class="num" in:fly={{ y: 8, duration: 180 }}>{count}</span>
        {/key}
      {/if}
    </span>
  </button>
  <div class="meta">
    {#if count > 0}
      <button class="reset" onclick={onreset} aria-label="Ulangi hitungan" title="Ulangi hitungan">
        <RotateCcw size={13} strokeWidth={2.2} />
      </button>
    {/if}
    <span class="of">{Math.min(count, target)} / {target}</span>
    {#if onskip && !done}
      <button class="skip" onclick={onskip} aria-label="Lewati hitungan, tandai selesai" title="Lewati hitungan">
        <ChevronsRight size={14} strokeWidth={2.2} />
      </button>
    {/if}
  </div>
</div>

<style>
  .counter {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
  }

  .dial {
    position: relative;
    width: 55px;
    height: 55px;
    border: 0;
    padding: 0;
    border-radius: 50%;
    background: var(--surface-solid);
    box-shadow: 0 4px 14px -6px rgb(0 0 0 / 0.35);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    transition: transform 0.12s var(--ease);
  }

  .dial:active {
    transform: scale(0.94);
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  }

  circle {
    fill: none;
    stroke-width: 4;
  }

  .track {
    stroke: var(--line);
  }

  .bar {
    stroke: var(--accent);
    stroke-linecap: round;
    transition: stroke-dashoffset 0.3s var(--ease);
  }

  .value {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-size: 1.3rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--accent);
  }

  .value > * {
    grid-area: 1 / 1;
  }

  .done {
    background: var(--accent);
  }

  .done .value {
    color: var(--on-accent);
  }

  .done .bar {
    stroke: transparent;
  }

  .check {
    display: grid;
  }

  /* Fixed side slots keep the x / y count centred under the dial,
     whichever of the reset and skip buttons is showing. */
  .meta {
    display: grid;
    grid-template-columns: 20px auto 20px;
    align-items: center;
    gap: 4px;
    height: 20px;
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--text-faint);
    font-variant-numeric: tabular-nums;
  }

  .of {
    grid-column: 2;
    text-align: center;
  }

  .reset {
    grid-column: 1;
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--text-faint);
    cursor: pointer;
  }

  .skip {
    grid-column: 3;
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--text-faint);
    cursor: pointer;
    touch-action: manipulation;
  }

  .skip:hover {
    color: var(--accent);
    background: var(--accent-soft);
  }

  .reset:hover {
    color: var(--accent);
    background: var(--accent-soft);
  }
</style>
