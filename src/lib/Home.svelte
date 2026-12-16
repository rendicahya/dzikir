<script lang="ts">
  import { onMount } from 'svelte';
  import { ArrowRight, Maximize, Minimize, Settings } from '@lucide/svelte';
  import { fullscreen, toggleFullscreen } from './fullscreen.svelte';
  import { startSession } from './router.svelte';
  import SettingsSheet from './SettingsSheet.svelte';
  import Scene from './Scene.svelte';
  import { settings } from './settings.svelte';
  import { formatMasehi, formatHijri } from './dates';

  let open = $state(false);
  let now = $state(new Date());
  const today = $derived(formatMasehi(now));
  const hijriToday = $derived(formatHijri(now, settings.hijriOffset));
  // Pagi from Subuh until before Ashar; petang from Ashar through the night.
  const current = $derived(now.getHours() >= 3 && now.getHours() < 15 ? 'pagi' : 'petang');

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
    <button class="half pagi" onclick={() => startSession('pagi')} aria-label="Buka Dzikir Pagi">
      <span class="title">
        <span class="kicker">Dzikir</span>
        <span class="name">Pagi</span>
        {#if current === 'pagi'}<span class="now">Waktunya sekarang</span>{/if}
        <span class="cta" class:current={current === 'pagi'}>Mulai baca <ArrowRight size={18} strokeWidth={2.5} /></span>
      </span>
      <span class="stage"><Scene kind="pagi" /></span>
    </button>

    <button class="half petang" onclick={() => startSession('petang')} aria-label="Buka Dzikir Petang">
      <svg class="wave" viewBox="0 0 400 22" preserveAspectRatio="none" aria-hidden="true">
        <path class="wave-fill" d="M0 0 H400 V6 C330 20 260 18 200 12 C130 6 60 10 0 16 Z" />
        <path class="wave-line" d="M400 6 C330 20 260 18 200 12 C130 6 60 10 0 16" />
      </svg>
      <span class="title">
        <span class="kicker">Dzikir</span>
        <span class="name">Petang</span>
        {#if current === 'petang'}<span class="now">Waktunya sekarang</span>{/if}
        <span class="cta" class:current={current === 'petang'}>Mulai baca <ArrowRight size={18} strokeWidth={2.5} /></span>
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
    </footer>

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

  .name::after {
    content: '';
    display: block;
    width: 62%;
    height: 4px;
    margin: 6px auto 0;
    border-radius: 50%;
    background: #f0b43c;
  }

  .petang .name::after {
    background: #ffcf7a;
  }

  .petang .title {
    text-shadow: 0 2px 10px rgb(60 20 70 / 0.35);
  }

  .now {
    margin-top: 10px;
    padding: 4px 11px;
    border-radius: 99px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-shadow: none;
    background: rgb(255 255 255 / 0.55);
    color: #145249;
  }

  .petang .now {
    background: rgb(255 255 255 / 0.2);
    color: #fff;
  }

  /* A clear button inside each half, so the scenes read as something to tap.
     It is a span: the whole half is already the button. */
  .cta {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 12px;
    padding: 9px 16px 9px 20px;
    border-radius: 99px;
    font-size: 0.92rem;
    font-weight: 700;
    letter-spacing: 0.01em;
    text-shadow: none;
    background: rgb(255 255 255 / 0.5);
    color: #145249;
    box-shadow: 0 4px 14px rgb(20 82 73 / 0.18);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    transition:
      transform 0.2s var(--ease),
      box-shadow 0.2s var(--ease);
  }

  .now + .cta {
    margin-top: 8px;
  }

  .petang .cta {
    background: rgb(255 255 255 / 0.18);
    color: #fff;
    box-shadow:
      inset 0 0 0 1.5px rgb(255 255 255 / 0.45),
      0 4px 14px rgb(40 10 60 / 0.25);
  }

  /* The session due now gets a solid button that gently calls for attention. */
  .pagi .cta.current {
    background: #145249;
    color: #fff;
    box-shadow: 0 6px 18px rgb(20 82 73 / 0.35);
  }

  .petang .cta.current {
    background: #fff;
    color: #5b2f78;
    box-shadow: 0 6px 18px rgb(40 10 60 / 0.35);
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
    .cta.current::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      box-shadow: 0 0 0 0 currentColor;
      animation: cta-pulse 2.4s ease-out infinite;
      pointer-events: none;
    }

    .pagi .cta.current::after {
      color: rgb(20 82 73 / 0.45);
    }

    .petang .cta.current::after {
      color: rgb(255 255 255 / 0.55);
    }

    .cta.current :global(svg) {
      animation: cta-nudge 2.4s var(--ease) infinite;
    }
  }

  @keyframes cta-pulse {
    0% {
      box-shadow: 0 0 0 0 currentColor;
    }
    70%,
    100% {
      box-shadow: 0 0 0 12px transparent;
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

  .wave {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    width: 100%;
    height: 22px;
  }

  .wave-fill {
    fill: #67b558;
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

  /* Short screens: keep the scenes roomy and drop the translation. */
  @media (max-height: 680px) {
    .id {
      display: none;
    }
  }

  .tools {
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
    position: absolute;
    top: max(12px, env(safe-area-inset-top));
    left: 12px;
    z-index: 2;
    max-width: calc(100% - 128px);
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin: 0;
    padding: 6px 14px;
    border-radius: 14px;
    background: rgb(12 52 72 / 0.22);
    color: #fff;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    text-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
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
