<script lang="ts">
  import { fly } from 'svelte/transition';
  import { RefreshCw } from '@lucide/svelte';
  import { update, applyUpdate } from './update.svelte';

  /** On the home screen it sits at the very bottom; in the reader, just above the footer. */
  let { home = false }: { home?: boolean } = $props();
</script>

{#if update.available}
  <div class="wrap" class:home transition:fly={{ y: 16, duration: 220 }}>
    <button class="update" onclick={applyUpdate} disabled={update.applying} aria-live="polite">
      <RefreshCw size={16} class={update.applying ? 'spin' : ''} />
      <span>{update.applying ? 'Memperbarui…' : 'Versi baru tersedia · Perbarui'}</span>
    </button>
  </div>
{/if}

<style>
  .wrap {
    position: fixed;
    /* Just above the reader's footer, clear of the toolbar. */
    bottom: calc(max(10px, env(safe-area-inset-bottom)) + 92px);
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    pointer-events: none;
    z-index: 100;
  }

  .wrap.home {
    bottom: max(14px, env(safe-area-inset-bottom));
  }

  .update {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 16px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: var(--on-accent);
    font: inherit;
    font-size: 0.85rem;
    font-weight: 700;
    box-shadow: var(--shadow), 0 0 0 3px rgb(255 255 255 / 0.35);
    cursor: pointer;
    touch-action: manipulation;
  }

  .update:hover:not(:disabled) {
    background: var(--accent-strong);
  }

  .update:disabled {
    cursor: progress;
  }

  .update :global(.spin) {
    animation: spin 1.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
