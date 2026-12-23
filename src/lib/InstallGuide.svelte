<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X, Share, SquarePlus, Check } from '@lucide/svelte';
  import { closeGuide } from './install.svelte';

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;
    e.stopImmediatePropagation(); // leave the sheet underneath open
    closeGuide();
  }
</script>

<svelte:window onkeydowncapture={onkeydown} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" transition:fade={{ duration: 160 }} onclick={(e) => e.target === e.currentTarget && closeGuide()}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Pasang di Layar Utama" transition:fly={{ y: 40, duration: 240 }}>
    <div class="top">
      <h2>Pasang di Layar Utama</h2>
      <button class="close" onclick={closeGuide} aria-label="Tutup"><X size={20} /></button>
    </div>
    <ol>
      <li><span class="ic"><Share size={18} /></span><span>Ketuk tombol <b>Bagikan</b>. Bila tidak terlihat, buka menu <b>•••</b> dulu.</span></li>
      <li><span class="ic"><SquarePlus size={18} /></span><span>Pilih <b>Tambah ke Layar Utama</b>.</span></li>
      <li><span class="ic"><Check size={18} /></span><span>Ketuk <b>Tambah</b>, lalu buka app dari ikonnya.</span></li>
    </ol>
    <p>Pilihannya tidak ada? Buka halaman ini di Safari.</p>
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 110;
    display: grid;
    place-items: end center;
    background: rgb(10 15 13 / 0.45);
  }

  .sheet {
    width: min(100%, 560px);
    padding: 14px 18px calc(18px + env(safe-area-inset-bottom));
    background: var(--surface-solid);
    color: var(--text);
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

  ol {
    margin: 8px 4px 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    font-size: 0.92rem;
    line-height: 1.45;
  }

  .ic {
    flex: none;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 11px;
    background: var(--accent-soft);
    color: var(--accent);
  }

  p {
    margin: 8px 4px 0;
    font-size: 0.8rem;
    color: var(--text-muted);
  }
</style>
