<script lang="ts">
  import { onMount } from 'svelte';
  import { Bell } from '@lucide/svelte';
  import { startSession } from './router.svelte';
  import SettingsSheet from './SettingsSheet.svelte';

  let open = $state(false);

  const base = import.meta.env.BASE_URL;
  const srcset = (ext: string) =>
    [480, 720, 941].map((w) => `${base}img/home-${w}.${ext} ${w}w`).join(', ');
  // Frame width is min(100vw, 100dvh × 941/1672).
  const sizes = '(min-aspect-ratio: 941/1672) 56.3vh, 100vw';

  onMount(() => {
    // Warm up the Arabic font so the first reading renders without a swap.
    document.fonts?.load('32px "LPMQ Isep Misbah"', 'بِسْمِ').catch(() => {});
  });
</script>

<main class="home">
  <img class="backdrop" src="{base}img/home-480.webp" alt="" aria-hidden="true" />

  <div class="frame">
    <picture>
      <source type="image/avif" srcset={srcset('avif')} {sizes} />
      <source type="image/webp" srcset={srcset('webp')} {sizes} />
      <img
        src="{base}img/home-720.webp"
        alt="Dzikir Pagi dan Dzikir Petang"
        width="941"
        height="1672"
        fetchpriority="high"
        decoding="async"
      />
    </picture>

    <!-- Hit areas follow the wave that divides the artwork. -->
    <button class="hit pagi" onclick={() => startSession('pagi')} aria-label="Buka Dzikir Pagi"></button>
    <button class="hit petang" onclick={() => startSession('petang')} aria-label="Buka Dzikir Petang"></button>

    <button class="gear" onclick={() => (open = true)} aria-label="Pengingat & pengaturan" title="Pengingat & pengaturan">
      <Bell size={20} />
    </button>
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
    background: #1d3c4a;
  }

  .backdrop {
    position: absolute;
    inset: -40px;
    width: calc(100% + 80px);
    height: calc(100% + 80px);
    object-fit: cover;
    filter: blur(28px) saturate(1.1) brightness(0.8);
  }

  .frame {
    position: relative;
    height: 100dvh;
    width: min(100vw, calc(100dvh * 941 / 1672));
    box-shadow: 0 0 80px rgb(0 0 0 / 0.35);
  }

  picture,
  img {
    display: block;
    width: 100%;
    height: 100%;
  }

  .frame img {
    /* Cropping only ever happens horizontally, so the hit areas stay aligned. */
    object-fit: cover;
  }

  .hit {
    position: absolute;
    inset: 0;
    border: 0;
    padding: 0;
    background: transparent;
    cursor: pointer;
    transition: background-color 0.25s var(--ease);
  }

  .hit.pagi {
    clip-path: polygon(0 0, 100% 0, 100% 46%, 80% 48.6%, 55% 50.6%, 25% 51%, 0 51.6%);
  }

  .hit.petang {
    clip-path: polygon(0 51.6%, 25% 51%, 55% 50.6%, 80% 48.6%, 100% 46%, 100% 100%, 0 100%);
  }

  @media (hover: hover) {
    .hit:hover {
      background: rgb(255 255 255 / 0.07);
    }
  }

  .hit:active {
    background: rgb(255 255 255 / 0.12);
  }

  .gear {
    position: absolute;
    top: max(12px, env(safe-area-inset-top));
    right: 12px;
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border: 0;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.22);
    color: #fff;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    cursor: pointer;
  }

  .gear:hover {
    background: rgb(255 255 255 / 0.34);
  }

  .hit:focus-visible {
    outline: none;
    background: rgb(255 255 255 / 0.14);
  }
</style>
