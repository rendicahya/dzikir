<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { Share2, Download, X, LoaderCircle } from '@lucide/svelte';
  import { renderCard, type ReadingCard, type FinishCard } from './card';

  interface Props {
    card: ReadingCard | FinishCard;
    /** File name without extension. */
    name: string;
    /** Caption sent alongside the image, for apps that take one. */
    caption: string;
    onclose: () => void;
    ontoast: (text: string) => void;
  }

  let { card, name, caption, onclose, ontoast }: Props = $props();

  let file = $state<File | null>(null);
  let url = $state('');
  let error = $state(false);

  $effect(() => {
    let alive = true;
    renderCard(card)
      .then((blob) => {
        if (!alive) return;
        file = new File([blob], `${name}.png`, { type: 'image/png' });
        url = URL.createObjectURL(blob);
      })
      .catch(() => alive && (error = true));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  });

  const canShareFile = $derived(!!file && !!navigator.canShare?.({ files: [file] }));

  async function shareFile() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], text: caption });
      onclose();
    } catch (e) {
      if ((e as DOMException).name !== 'AbortError') ontoast('Gagal membagikan, coba unduh gambarnya');
    }
  }

  function download() {
    if (!file) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    ontoast('Gambar diunduh');
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') onclose();
  }
</script>

<svelte:window {onkeydown} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" transition:fade={{ duration: 160 }} onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Bagikan" transition:fly={{ y: 40, duration: 240 }}>
    <div class="top">
      <h2>Bagikan sebagai gambar</h2>
      <button class="close" onclick={onclose} aria-label="Tutup"><X size={20} /></button>
    </div>

    <div class="preview">
      {#if url}
        <img src={url} alt="Pratinjau kartu {card.kind === 'reading' ? card.title : card.label}" />
      {:else if error}
        <p class="msg">Gambar gagal dibuat.</p>
      {:else}
        <LoaderCircle size={28} class="spin" />
      {/if}
    </div>

    <div class="actions">
      {#if canShareFile}
        <button class="btn primary" onclick={shareFile}><Share2 size={17} /> Bagikan</button>
        <button class="btn" onclick={download} disabled={!file}><Download size={17} /> Unduh</button>
      {:else}
        <button class="btn primary" onclick={download} disabled={!file}><Download size={17} /> Unduh gambar</button>
      {/if}
    </div>
  </div>
</div>

<style>
  .backdrop {
    position: absolute;
    inset: 0;
    z-index: 10;
    display: grid;
    place-items: end center;
    background: rgb(10 15 13 / 0.45);
  }

  .sheet {
    display: flex;
    flex-direction: column;
    gap: 14px;
    width: 100%;
    max-height: 100%;
    padding: 14px 18px calc(18px + env(safe-area-inset-bottom));
    background: var(--surface-solid);
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    box-shadow: var(--shadow);
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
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

  .preview {
    flex: 1;
    min-height: 200px;
    display: grid;
    place-items: center;
    color: var(--text-faint);
    overflow: hidden;
  }

  .preview img {
    display: block;
    max-width: 100%;
    max-height: min(62vh, 640px);
    border-radius: 12px;
    box-shadow: 0 6px 24px -8px rgb(0 0 0 / 0.35);
  }

  .msg {
    margin: 0;
  }

  .actions {
    display: flex;
    gap: 10px;
  }

  .btn {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 48px;
    border-radius: 13px;
    border: 1px solid var(--line);
    background: var(--surface-solid);
    color: var(--text);
    font-weight: 600;
    font-size: 0.92rem;
    cursor: pointer;
  }

  .btn.primary {
    background: var(--accent);
    border-color: transparent;
    color: var(--on-accent);
  }

  .btn:disabled {
    opacity: 0.5;
    cursor: default;
  }
</style>
