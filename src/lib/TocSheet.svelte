<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X, Check } from '@lucide/svelte';
  import type { Dzikir } from './types';

  interface Props {
    items: Dzikir[];
    /** 0-based index of the reading on screen, `null` on the completion screen. */
    current: number | null;
    counts: Record<number, number>;
    /** Indexes already passed in this sitting. */
    visited: number;
    onpick: (index: number) => void;
    onclose: () => void;
  }

  let { items, current, counts, visited, onpick, onclose }: Props = $props();

  let list: HTMLOListElement | undefined = $state();

  $effect(() => {
    // Center the current reading by scrolling the list only: scrollIntoView would
    // also scroll the reader behind and push the sheet's header out of view.
    const el = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (list && el) list.scrollTop = el.offsetTop -(list.clientHeight - el.offsetHeight) / 2;
  });

  const isDone = (item: Dzikir, i: number) =>
    item.repeat > 1 ? (counts[item.id] ?? 0) >= item.repeat : i < visited;

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') onclose();
  }
</script>

<svelte:window {onkeydown} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" transition:fade={{ duration: 160 }} onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Daftar bacaan" transition:fly={{ y: 40, duration: 240 }}>
    <div class="top">
      <h2>Daftar bacaan</h2>
      <button class="close" onclick={onclose} aria-label="Tutup"><X size={20} /></button>
    </div>

    <ol bind:this={list}>
      {#each items as item, i (item.id)}
        {@const done = isDone(item, i)}
        <li>
          <button class="item" class:done aria-current={i === current} onclick={() => onpick(i)}>
            <span class="no">
              {#if done}<Check size={14} strokeWidth={3} />{:else}{i + 1}{/if}
            </span>
            <span class="title">{item.title}</span>
            {#if item.repeat > 1}
              <span class="count">{Math.min(counts[item.id] ?? 0, item.repeat)}/{item.repeat}</span>
            {/if}
          </button>
        </li>
      {/each}
    </ol>
  </div>
</div>

<style>
  .backdrop {
    position: absolute;
    inset: 0;
    z-index: 10;
    display: grid;
    /* A row the height of the screen, so a long list can't grow the sheet past the top. */
    grid-template-rows: minmax(0, 1fr);
    place-items: end center;
    background: rgb(10 15 13 / 0.45);
  }

  .sheet {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    max-height: 85%;
    min-height: 0;
    padding: 14px 12px calc(12px + env(safe-area-inset-bottom));
    background: var(--surface-solid);
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    box-shadow: var(--shadow);
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 6px;
  }

  h2 {
    margin: 0 0 0 4px;
    font-size: 1rem;
    font-weight: 700;
  }

  .close {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border: 0;
    border-radius: 11px;
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
  }

  .close:hover {
    background: var(--accent-soft);
    color: var(--accent);
  }

  ol {
    position: relative;
    min-height: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .item {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 48px;
    padding: 6px 10px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .item:hover {
    background: var(--accent-soft);
  }

  .item[aria-current='true'] {
    background: var(--accent-soft);
    box-shadow: inset 3px 0 0 var(--accent);
  }

  .no {
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--line);
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
  }

  .done .no {
    background: var(--accent);
    color: var(--on-accent);
  }

  .title {
    flex: 1;
    font-size: 0.93rem;
    font-weight: 600;
    line-height: 1.3;
  }

  .item[aria-current='true'] .title {
    color: var(--accent);
  }

  .count {
    flex: none;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-faint);
    font-variant-numeric: tabular-nums;
  }
</style>
