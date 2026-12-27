<script lang="ts">
  import { onMount } from 'svelte';
  import { ArrowRight, CircleCheck, Clock, Flame, Maximize, Minimize, Settings, X } from '@lucide/svelte';
  import { fullscreen, toggleFullscreen } from './fullscreen.svelte';
  import { openFromHome, openTimes } from './router.svelte';
  import SettingsSheet from './SettingsSheet.svelte';
  import Scene from './Scene.svelte';
  import { settings } from './settings.svelte';
  import { install, requestInstall, dismissInstall } from './install.svelte';
  import { formatMasehi, formatHijri } from './dates';
  import { doneOn, loadHistory, streak } from './history';
  import type { Session } from './types';

  let open = $state(false);
  let now = $state(new Date());
  const today = $derived(formatMasehi(now));
  const hijriToday = $derived(formatHijri(now, settings.hijriOffset));
  // Pagi from Subuh until before Ashar; petang from Ashar through the night.
  const current = $derived(now.getHours() >= 3 && now.getHours() < 15 ? 'pagi' : 'petang');

  // Home is remounted after every session, so reading the history once is enough.
  const history = loadHistory();
  const status = $derived(
    Object.fromEntries(
      (['pagi', 'petang'] as Session[]).map((s) => [s, { done: doneOn(history[s], now), streak: streak(history[s], now) }]),
    ) as Record<Session, { done: boolean; streak: number }>,
  );

  onMount(() => {
    // Warm up the Arabic font so the first reading renders without a swap.
    document.fonts?.load('32px "LPMQ Isep Misbah"', 'بِسْمِ').catch(() => {});
    // Keep the date right if the app is left open past midnight.
    const tick = setInterval(() => (now = new Date()), 60_000);
    return () => clearInterval(tick);
  });
</script>

<main class="home">
  <div class="frame">
    <button class="half pagi" onclick={(e) => openFromHome('pagi', e.currentTarget)} aria-label={`Buka Dzikir Pagi${status.pagi.done ? ' (sudah dibaca hari ini)' : ''}`}>
      <span class="title">
        <span class="kicker">Dzikir</span>
        <span class="name">Pagi</span>
        {#if status.pagi.done}
          <span class="cta read">Sudah dibaca hari ini <CircleCheck size={18} strokeWidth={2.5} /></span>
        {:else}
          <span class="cta" class:current={current === 'pagi'}>Mulai baca <ArrowRight size={18} strokeWidth={2.5} /></span>
        {/if}
        {#if status.pagi.streak >= 2}
          <span class="streak"><Flame size={14} strokeWidth={2.5} /> {status.pagi.streak} hari berturut-turut</span>
        {/if}
      </span>
      <span class="stage"><Scene kind="pagi" /></span>
    </button>

    <button class="half petang" onclick={(e) => openFromHome('petang', e.currentTarget)} aria-label={`Buka Dzikir Petang${status.petang.done ? ' (sudah dibaca hari ini)' : ''}`}>
      <svg class="wave" viewBox="0 0 400 22" preserveAspectRatio="none" aria-hidden="true">
        <path class="wave-fill" d="M0 0 H400 V6 C330 20 260 18 200 12 C130 6 60 10 0 16 Z" />
        <path class="wave-line" d="M400 6 C330 20 260 18 200 12 C130 6 60 10 0 16" />
      </svg>
      <span class="title">
        <span class="kicker">Dzikir</span>
        <span class="name">Petang</span>
        {#if status.petang.done}
          <span class="cta read">Sudah dibaca hari ini <CircleCheck size={18} strokeWidth={2.5} /></span>
        {:else}
          <span class="cta" class:current={current === 'petang'}>Mulai baca <ArrowRight size={18} strokeWidth={2.5} /></span>
        {/if}
        {#if status.petang.streak >= 2}
          <span class="streak"><Flame size={14} strokeWidth={2.5} /> {status.petang.streak} hari berturut-turut</span>
        {/if}
      </span>
      <span class="stage"><Scene kind="petang" /></span>
    </button>

    <footer class="ayat">
      <p class="ar" lang="ar" dir="rtl">
        <span>يَا أَيُّهَا الَّذِينَ آمَنُوا اذْكُرُوا اللَّهَ ذِكْرًا كَثِيرًا ۝</span>
        <span>وَسَبِّحُوهُ بُكْرَةً وَأَصِيلًا</span>
      </p>
      <p class="id">
        “Wahai orang-orang yang beriman, ingatlah Allah dengan zikir sebanyak-banyaknya, dan bertasbihlah kepada-Nya
        pada waktu pagi dan petang.”
      </p>
      <p class="ref">QS. Al-Ahzab: 41–42</p>
      <button class="times" onclick={openTimes}><Clock size={15} /> Kapan waktu membacanya?</button>
    </footer>

    {#if install.invite}
      <aside class="install" aria-label="Pasang app">
        <img src="{import.meta.env.BASE_URL}favicon.svg" alt="" width="36" height="36" />
        <span class="pitch"><b>Pasang di Layar Utama</b><span>Cepat dibuka, bisa offline</span></span>
        <button class="get" onclick={requestInstall}>Pasang</button>
        <button class="later" onclick={dismissInstall} aria-label="Tutup ajakan pasang"><X size={18} /></button>
      </aside>
    {/if}

    <p class="date">
      <span class="masehi">{today}</span>
      {#if hijriToday}<span class="hijri">{hijriToday}</span>{/if}
    </p>

    <div class="tools">
      {#if fullscreen.supported}
        <button
          class="tool"
          onclick={toggleFullscreen}
          aria-label={fullscreen.active ? 'Keluar dari layar penuh' : 'Layar penuh'}
          title={fullscreen.active ? 'Keluar dari layar penuh' : 'Layar penuh'}
        >
          {#if fullscreen.active}<Minimize size={20} />{:else}<Maximize size={20} />{/if}
        </button>
      {/if}
      <button class="tool" onclick={() => (open = true)} aria-label="Pengaturan" title="Pengaturan">
        <Settings size={20} />
      </button>
    </div>
  </div>

  {#if open}
    <SettingsSheet onclose={() => (open = false)} />
  {/if}
</main>

<style>
  .home {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    overflow: hidden;
    background: linear-gradient(#5fb8e6, #f3d79a 45%, #b86a86 55%, #3b2250);
  }

  .frame {
    position: relative;
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    /* Fill whatever the browser leaves us: phones in a tab keep the full width. */
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  /* Wide screens (tablet landscape, desktop): a centred phone-like column. */
  @media (min-aspect-ratio: 3/4) {
    .frame {
      width: min(100%, max(440px, 56dvh));
      box-shadow: 0 0 80px rgb(0 0 0 / 0.35);
    }
  }

  .half {
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    border: 0;
    padding: 0;
    overflow: hidden;
    font: inherit;
    cursor: pointer;
    transition: filter 0.25s var(--ease);
  }

  .half.pagi {
    padding-top: calc(max(12px, env(safe-area-inset-top)) + 56px);
    background: linear-gradient(#4fb1e6 0%, #96d4f0 38%, #e9f3e0 66%, #fde9a8 100%);
    color: #145249;
  }

  .half.petang {
    /* Overlap by a pixel so no seam shows at fractional sizes. */
    margin-top: -1px;
    padding-top: 30px;
    background: linear-gradient(#4a2e78 0%, #8a4a8e 34%, #df6d86 66%, #f7a35c 100%);
    color: #fff;
  }

  @media (hover: hover) {
    .half:hover {
      filter: brightness(1.05);
    }
  }

  .half:active {
    filter: brightness(1.08);
  }

  .half:focus-visible {
    outline: 3px solid rgb(255 255 255 / 0.85);
    outline-offset: -6px;
  }

  .title {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    line-height: 1;
  }

  .stage {
    position: relative;
    flex: 1 1 0;
    align-self: stretch;
    min-height: 0;
    /* Let the empty sky at the top of the scene slide under the title. */
    margin-top: -14%;
  }

  .kicker {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: clamp(1rem, 5.4cqw, 1.35rem);
    font-weight: 600;
    letter-spacing: 0.04em;
    opacity: 0.9;
  }

  .kicker::before,
  .kicker::after {
    content: '';
    width: 26px;
    height: 2px;
    border-radius: 2px;
    background: currentColor;
    opacity: 0.45;
  }

  .name {
    margin-top: 2px;
    font-size: clamp(2.6rem, 16cqw, 4.2rem);
    font-weight: 800;
    letter-spacing: -0.02em;
  }

  .petang .title {
    text-shadow: 0 2px 10px rgb(60 20 70 / 0.35);
  }

  /* A plain "read" prompt inside each half, so the scenes read as something to
     tap. It is a span: the whole half is already the button. */
  .cta {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: 0.01em;
    transition: transform 0.2s var(--ease);
  }

  .cta :global(svg) {
    transition: transform 0.2s var(--ease);
  }

  @media (hover: hover) {
    .half:hover .cta {
      transform: translateY(-1px);
    }
    .half:hover .cta :global(svg) {
      transform: translateX(3px);
    }
  }

  .half:active .cta {
    transform: scale(0.96);
  }

  @media (prefers-reduced-motion: no-preference) {
    /* The session due now nudges its arrow to call for attention. */
    .cta.current :global(svg) {
      animation: cta-nudge 2.4s var(--ease) infinite;
    }
  }

  @keyframes cta-nudge {
    0%,
    60%,
    100% {
      transform: translateX(0);
    }
    75% {
      transform: translateX(4px);
    }
  }

  /* Today's session already read: a quiet check instead of the call to read. */
  .cta.read {
    font-weight: 600;
    opacity: 0.85;
  }

  .streak {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-top: 6px;
    font-size: 0.78rem;
    font-weight: 600;
    opacity: 0.85;
  }

  .streak :global(svg) {
    color: #f08a24;
  }

  .petang .streak :global(svg) {
    color: #ffcf7a;
  }

  .wave {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    width: 100%;
    height: 22px;
  }

  .wave-fill {
    /* The front rise of the morning scene (--front in Scene.svelte). */
    fill: #5aa94e;
  }

  .wave-line {
    fill: none;
    stroke: #fbe7a1;
    stroke-width: 3;
    vector-effect: non-scaling-stroke;
  }

  .ayat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    /* Overlap the scene by a pixel so no seam shows at fractional sizes. */
    margin-top: -1px;
    padding: 4px 18px max(12px, env(safe-area-inset-bottom));
    position: relative;
    background: #4a2b5e;
    color: rgb(255 255 255 / 0.88);
    text-align: center;
  }

  .ayat p {
    margin: 0;
  }

  /* One ayah per line. */
  .ar span {
    display: block;
  }

  .ar {
    font-family: var(--font-arabic);
    font-size: clamp(1rem, 5cqw, 1.25rem);
    line-height: 1.9;
    color: #fff;
    text-wrap: balance;
  }

  .id {
    font-size: 0.72rem;
    line-height: 1.45;
    max-width: 36em;
    text-wrap: balance;
  }

  .ref {
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #f3c46b;
  }

  .times {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    margin-bottom: -6px;
    padding: 0 14px;
    border: 0;
    background: transparent;
    color: #fff;
    font-size: 0.8rem;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: rgb(255 255 255 / 0.4);
    text-underline-offset: 4px;
    cursor: pointer;
  }

  /* Invitation to install, a strip under the verse that can be waved away. */
  .install {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 6px max(8px, env(safe-area-inset-bottom)) 14px;
    background: #38204a;
    color: #fff;
  }

  .install img {
    flex: none;
    border-radius: 9px;
  }

  .pitch {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    font-size: 0.74rem;
    line-height: 1.35;
    color: rgb(255 255 255 / 0.8);
  }

  .pitch b {
    font-size: 0.86rem;
    color: #fff;
  }

  .get {
    flex: none;
    height: 36px;
    padding: 0 14px;
    border: 0;
    border-radius: 11px;
    background: #f3c46b;
    color: #38204a;
    font-size: 0.84rem;
    font-weight: 700;
    cursor: pointer;
  }

  .later {
    flex: none;
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border: 0;
    border-radius: 11px;
    background: transparent;
    color: rgb(255 255 255 / 0.75);
    cursor: pointer;
  }

  /* Short screens: keep the scenes roomy and drop the translation. */
  @media (max-height: 680px) {
    .id {
      display: none;
    }

    .half.pagi {
      padding-top: calc(max(12px, env(safe-area-inset-top)) + 40px);
    }

    .half.petang {
      padding-top: 24px;
    }

    .name {
      font-size: clamp(2.4rem, 14cqw, 3.4rem);
    }

    .cta {
      margin-top: 6px;
    }

    .stage {
      margin-top: -9%;
    }
  }

  .tools {
    view-transition-name: home-tools;
    position: absolute;
    top: max(12px, env(safe-area-inset-top));
    right: 12px;
    z-index: 2;
    display: flex;
    gap: 8px;
  }

  .tool {
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border: 0;
    border-radius: 50%;
    background: rgb(12 52 72 / 0.22);
    color: #fff;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    cursor: pointer;
  }

  .tool:hover {
    background: rgb(12 52 72 / 0.34);
  }

  .date {
    view-transition-name: home-date;
    position: absolute;
    top: max(12px, env(safe-area-inset-top));
    left: 12px;
    z-index: 2;
    max-width: calc(100% - 128px);
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin: 0;
    padding: 4px 6px;
    color: #fff;
    text-shadow:
      0 1px 2px rgb(12 52 72 / 0.45),
      0 0 10px rgb(12 52 72 / 0.3);
    line-height: 1.3;
    pointer-events: none;
  }

  .masehi {
    font-size: 0.82rem;
    font-weight: 700;
  }

  .hijri {
    font-size: 0.76rem;
    font-weight: 500;
    opacity: 0.95;
  }
</style>
