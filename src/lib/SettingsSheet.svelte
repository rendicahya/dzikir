<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X, CalendarPlus, Download, Minus, Plus } from '@lucide/svelte';
  import { formatHijri } from './dates';
  import { settings } from './settings.svelte';
  import { fullscreen, toggleFullscreen } from './fullscreen.svelte';
  import { wakeLockSupported } from './wakelock';
  import { calendarFile, googleCalendarUrl } from './reminders';
  import { sessionLabel } from './data';
  import type { Session } from './types';

  interface Props {
    onclose: () => void;
    ontoast?: (text: string) => void;
  }

  let { onclose, ontoast }: Props = $props();

  const canVibrate = typeof navigator.vibrate === 'function';
  const sessions: Session[] = ['pagi', 'petang'];
  const times = $derived({ pagi: settings.reminderPagi, petang: settings.reminderPetang });

  function setTime(session: Session, value: string) {
    if (!/^\d{2}:\d{2}$/.test(value)) return;
    if (session === 'pagi') settings.reminderPagi = value;
    else settings.reminderPetang = value;
  }

  const hijriToday = $derived(formatHijri(new Date(), settings.hijriOffset));

  function shiftHijri(by: number) {
    settings.hijriOffset = Math.max(-2, Math.min(2, settings.hijriOffset + by));
  }

  function downloadIcs() {
    const file = calendarFile(times);
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    ontoast?.('Buka file .ics untuk menambahkannya ke kalender');
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') onclose();
  }
</script>

<svelte:window {onkeydown} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" transition:fade={{ duration: 160 }} onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Pengaturan" transition:fly={{ y: 40, duration: 240 }}>
    <div class="top">
      <h2>Pengaturan</h2>
      <button class="close" onclick={onclose} aria-label="Tutup"><X size={20} /></button>
    </div>

    <div class="body">
      <section>
        <h3>Saat membaca</h3>
        <label class="row" class:off={!canVibrate}>
          <span class="text">
            <span class="name">Getar saat menghitung</span>
            <span class="hint">{canVibrate ? 'Getar singkat tiap hitungan, lebih panjang saat target tercapai' : 'Tidak didukung di perangkat ini'}</span>
          </span>
          <input type="checkbox" class="switch" bind:checked={settings.vibrate} disabled={!canVibrate} />
        </label>
        <label class="row" class:off={!wakeLockSupported}>
          <span class="text">
            <span class="name">Layar tetap menyala</span>
            <span class="hint">{wakeLockSupported ? 'Layar tidak mati sendiri selama dzikir dibuka' : 'Tidak didukung di peramban ini'}</span>
          </span>
          <input type="checkbox" class="switch" bind:checked={settings.keepAwake} disabled={!wakeLockSupported} />
        </label>
        {#if fullscreen.supported}
          <label class="row">
            <span class="text"><span class="name">Layar penuh</span></span>
            <input type="checkbox" class="switch" checked={fullscreen.active} onchange={toggleFullscreen} />
          </label>
        {/if}
      </section>

      <section>
        <h3>Pengingat harian</h3>
        {#each sessions as session (session)}
          <label class="row">
            <span class="text"><span class="name">{sessionLabel[session]}</span></span>
            <input
              type="time"
              class="time"
              value={times[session]}
              onchange={(e) => setTime(session, e.currentTarget.value)}
            />
          </label>
        {/each}
        <p class="note">
          Pengingat dipasang sebagai acara harian di aplikasi kalender, jadi tetap berbunyi walau app ini tertutup.
        </p>
        <button class="btn primary" onclick={downloadIcs}>
          <Download size={17} /> Tambahkan ke kalender (.ics)
        </button>
        <div class="gcal">
          {#each sessions as session (session)}
            <a class="btn" href={googleCalendarUrl(session, times[session])} target="_blank" rel="noopener">
              <CalendarPlus size={17} /> Google: {session === 'pagi' ? 'Pagi' : 'Petang'}
            </a>
          {/each}
        </div>
      </section>

      <section>
        <h3>Tanggal Hijriah</h3>
        <div class="row">
          <span class="text">
            <span class="name">{hijriToday ?? 'Tidak didukung di peramban ini'}</span>
            <span class="hint">Geser bila berbeda dengan kalender setempat</span>
          </span>
          <div class="stepper" class:off={!hijriToday}>
            <button onclick={() => shiftHijri(-1)} disabled={!hijriToday || settings.hijriOffset <= -2} aria-label="Mundurkan satu hari">
              <Minus size={16} />
            </button>
            <span class="offset">{settings.hijriOffset > 0 ? '+' : ''}{settings.hijriOffset}</span>
            <button onclick={() => shiftHijri(1)} disabled={!hijriToday || settings.hijriOffset >= 2} aria-label="Majukan satu hari">
              <Plus size={16} />
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: grid;
    place-items: end center;
    background: rgb(10 15 13 / 0.45);
  }

  .sheet {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: min(100%, 560px);
    /* Inside the reader panel the backdrop is laid out against the panel, not the viewport. */
    max-height: min(92dvh, 100%);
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

  .close:hover {
    background: var(--accent-soft);
    color: var(--accent);
  }

  .body {
    overflow-y: auto;
    padding: 0 4px;
  }

  section + section {
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }

  h3 {
    margin: 0 0 4px;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-faint);
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    min-height: 52px;
    cursor: pointer;
  }

  .row.off {
    cursor: default;
  }

  .row.off .name {
    color: var(--text-faint);
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .name {
    font-weight: 600;
    font-size: 0.95rem;
  }

  .hint,
  .note {
    font-size: 0.8rem;
    line-height: 1.45;
    color: var(--text-faint);
  }

  .note {
    margin: 6px 0 12px;
  }

  .switch {
    appearance: none;
    flex: none;
    position: relative;
    width: 44px;
    height: 26px;
    margin: 0;
    border-radius: 999px;
    background: var(--line);
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .switch::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);
    transition: transform 0.2s var(--ease);
  }

  .switch:checked {
    background: var(--accent);
  }

  .switch:checked::after {
    transform: translateX(18px);
  }

  .switch:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .switch:focus-visible,
  .time:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .time {
    height: 38px;
    padding: 0 10px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--surface-sunk, transparent);
    color: var(--text);
    font: inherit;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color-scheme: light dark;
  }

  .btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    height: 46px;
    border-radius: 13px;
    border: 1px solid var(--line);
    background: var(--surface-solid);
    color: var(--text);
    font-weight: 600;
    font-size: 0.9rem;
    text-decoration: none;
    cursor: pointer;
  }

  .btn.primary {
    background: var(--accent);
    border-color: transparent;
    color: var(--on-accent);
  }

  .row:has(.stepper) {
    cursor: default;
  }

  .stepper {
    flex: none;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--line);
    border-radius: 12px;
  }

  .stepper button {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: var(--text);
    cursor: pointer;
  }

  .stepper button:hover:not(:disabled) {
    background: var(--accent-soft);
    color: var(--accent);
  }

  .stepper button:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .offset {
    min-width: 2ch;
    text-align: center;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .gcal {
    display: flex;
    gap: 10px;
    margin-top: 10px;
  }
</style>
