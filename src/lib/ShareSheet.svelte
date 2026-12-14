<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { Share2, Download, X, LoaderCircle, Link } from '@lucide/svelte';
  import { renderCard, type ShareItem } from './card';

  interface Props {
    items: ShareItem[];
    onclose: () => void;
    ontoast: (text: string) => void;
  }

  let { items, onclose, ontoast }: Props = $props();

  let active = $state(0);
  const item = $derived(items[active]);

  /** Rendered cards, kept per tab so switching back is instant. */
  let rendered = $state<({ file: File; url: string } | 'error' | undefined)[]>([]);
  const done = $derived(rendered[active]);
  const file = $derived(typeof done === 'object' ? done.file : null);
  const url = $derived(typeof done === 'object' ? done.url : '');
  const error = $derived(done === 'error');

  $effect(() => {
    const i = active;
    if (rendered[i]) return;
    const { card, name } = items[i];
    renderCard(card)
      .then((blob) => {
        rendered[i] = { file: new File([blob], `${name}.png`, { type: 'image/png' }), url: URL.createObjectURL(blob) };
      })
      .catch(() => (rendered[i] = 'error'));
  });

  $effect(() => () => {
    for (const r of rendered) if (typeof r === 'object') URL.revokeObjectURL(r.url);
  });

  const canShareFile = $derived(!!file && !!navigator.canShare?.({ files: [file] }));

  async function copyLink() {
    if (!item.link) return;
    try {
      await navigator.clipboard.writeText(item.link);
      ontoast('Tautan disalin');
    } catch {
      ontoast('Gagal menyalin tautan');
    }
  }

  async function shareFile() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], text: item.caption });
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
      <h2>Bagikan</h2>
      <button class="close" onclick={onclose} aria-label="Tutup"><X size={20} /></button>
    </div>

    {#if items.length > 1}
      <div class="tabs" role="tablist" aria-label="Yang dibagikan">
        {#each items as it, i (it.tab)}
          <button role="tab" aria-selected={i === active} class:on={i === active} onclick={() => (active = i)}>
            {it.tab}
          </button>
        {/each}
      </div>
    {/if}

    <div class="preview">
      {#if url}
        <img src={url} alt="Pratinjau kartu {item.tab}" />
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
    {#if item.link}
      <button class="btn link" onclick={copyLink}><Link size={17} /> Salin tautan aplikasi</button>
    {/if}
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

  .tabs {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 13px;
    background: var(--accent-soft);
  }

  .tabs button {
    flex: 1;
    height: 38px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--text-muted);
    font: inherit;
    font-weight: 600;
    font-size: 0.9rem;
    cursor: pointer;
  }

  .tabs button.on {
    background: var(--surface-solid);
    color: var(--accent);
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.12);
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

  .btn.link {
    flex: none;
    height: 42px;
    border: 0;
    background: transparent;
    color: var(--accent);
  }

  .btn:disabled {
    opacity: 0.5;
    cursor: default;
  }
</style>
