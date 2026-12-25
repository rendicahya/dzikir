<script lang="ts">
  import { fly, fade } from 'svelte/transition';
  import {
    House,
    ChevronLeft,
    ChevronRight,
    ZoomIn,
    ZoomOut,
    Sun,
    Moon,
    RotateCcw,
    Share2,
    Settings,
    List,
    Maximize,
    Minimize,
    Headphones,
  } from '@lucide/svelte';
  import { fullscreen, toggleFullscreen } from './fullscreen.svelte';
  import { onMount, untrack } from 'svelte';
  import SettingsSheet from './SettingsSheet.svelte';
  import TocSheet from './TocSheet.svelte';
  import { loadProgress, saveProgress, clearProgress } from './progress';
  import { markDone } from './history';
  import { sessionRead } from './push.svelte';
  import { holdScreen } from './wakelock';
  import ShareSheet from './ShareSheet.svelte';
  import type { ShareItem } from './card';
  import Counter from './Counter.svelte';
  import AudioPlayer from './AudioPlayer.svelte';
  import { connect, openTrack, playFrom, preload, recitation, toggle } from './recitation.svelte';
  import { afterPlay, nextAudible } from './listen';
  import Scene from './Scene.svelte';
  import { readings, sessionLabel } from './data';
  import { navigate, goHome, startSession } from './router.svelte';
  import { settings, zoomIn, zoomOut, toggleTheme, buzz, SCALE_MIN, SCALE_MAX } from './settings.svelte';
  import { swipe } from './swipe';
  import type { Dzikir, Session } from './types';

  interface Props {
    session: Session;
    /** 0-based reading index, or `null` for the completion screen. */
    index: number | null;
  }

  let { session, index }: Props = $props();

  const items = $derived(readings[session]);
  const total = $derived(items.length);
  const done = $derived(index === null || index >= total);
  const current = $derived(done ? null : items[index!]);
  const position = $derived(done ? total : index! + 1);
  const other: Session = $derived(session === 'pagi' ? 'petang' : 'pagi');

  // Repetition counts for this sitting, keyed by reading id, restored from where it was left off.
  // svelte-ignore state_referenced_locally (the reader is keyed by session)
  const saved = loadProgress(session);
  let counts = $state<Record<number, number>>(saved?.counts ?? {});
  let furthest = $state(saved?.furthest ?? 0);

  $effect(() => {
    const at = index ?? total;
    if (at > furthest) furthest = at;
    saveProgress(session, { index, counts: $state.snapshot(counts), furthest });
  });

  // Reaching the closing page marks this session as read today.
  $effect(() => {
    if (!done) return;
    markDone(session);
    untrack(() => sessionRead(session));
  });

  // Keep the screen on while reading, if the user wants it.
  $effect(() => {
    if (settings.keepAwake) return holdScreen();
  });
  const count = $derived(current ? (counts[current.id] ?? 0) : 0);

  // Slide direction for the page transition: 1 = forward, -1 = back.
  let direction = $state(1);
  let scroller: HTMLElement | undefined = $state();

  function go(to: number | null) {
    const from = index ?? total;
    direction = (to ?? total) >= from ? 1 : -1;
    const target = to !== null && to >= total ? null : to;
    navigate({ session, index: target }, { replace: true });
    scroller?.scrollTo({ top: 0 });
    if (target === null) listening = false;
    // Start the audio right here rather than in an effect: with the screen locked,
    // browsers only let playback carry on from the event that ended the last clip.
    openReading(target === null ? null : items[target]);
  }

  const next = () => {
    if (done) return;
    if (listening) listenNext();
    else go(index! + 1);
  };
  const prev = () => (done ? go(total - 1) : index! > 0 && go(index! - 1));

  function increment() {
    if (!current) return;
    const n = Math.min(count + 1, current.repeat);
    counts[current.id] = n;
    if (n === current.repeat) buzz(n > 1 ? [18, 60, 18] : 12);
    else buzz(8);
  }

  // ───── Listening mode: recite one reading after another, counting along ─────

  let listening = $state(false);
  /** Readings passed over because they have no recording, by id. */
  let unheard = $state<number[]>([]);
  const unheardItems = $derived(items.map((item, i) => ({ item, i })).filter(({ item }) => unheard.includes(item.id)));

  /** Hands the reading to the player; in listening mode it starts at once. */
  function openReading(item: Dzikir | null) {
    const clips = item?.audio;
    const changed = openTrack(
      item && clips ? { key: `${session}/${item.id}`, clips, title: item.title, album: sessionLabel[session] } : null,
    );
    if (changed && listening) play();
  }

  function play() {
    playFrom();
    // Have what follows ready, as loading may stall with the screen locked.
    const after = nextAudible(items, index!).index;
    preload([...(current?.audio ?? []), ...(after === null ? [] : items[after].audio!)]);
  }

  // Also covers the first reading and changes of address outside go().
  $effect(() => {
    const item = current;
    untrack(() => {
      openReading(item);
      if (item) unheard = unheard.filter((id) => id !== item.id);
    });
  });

  onMount(() =>
    connect({
      onfinish: () => {
        if (!listening || !current) return;
        const after = afterPlay(current.repeat, count);
        if (after.count !== count) counts[current.id] = after.count;
        if (after.action === 'repeat') playFrom();
        else if (after.action === 'next') listenNext();
        else showToast(`Silakan hitung sendiri sampai ${current.repeat}×`);
      },
      onnext: () => next(),
      onprev: () => prev(),
    }),
  );

  /** On to the next reading that can be heard, saying which ones were passed over. */
  function listenNext() {
    const { index: to, passed } = nextAudible(items, index!);
    if (passed.length) {
      unheard = [...new Set([...unheard, ...passed.map((i) => items[i].id)])];
      showToast(passed.length === 1 ? `Bacaan ${passed[0] + 1} dilewati, belum ada audio` : `${passed.length} bacaan dilewati, belum ada audio`);
    }
    go(to);
  }

  function toggleListening() {
    listening = !listening;
    if (!listening) return;
    if (!current?.audio) listenNext();
    else if (recitation.position && !recitation.playing && !recitation.loading) toggle();
    else if (!recitation.playing && !recitation.loading) play();
  }

  const resetCount = () => current && (counts[current.id] = 0);

  let advanceTimer: ReturnType<typeof setTimeout> | undefined;

  /** Counts one; the count that reaches the target shows the check for a moment, then moves on by itself. */
  function countUp() {
    if (!current || count >= current.repeat) return;
    clearTimeout(advanceTimer);
    increment();
    if (count === current.repeat) {
      const id = current.id;
      advanceTimer = setTimeout(() => current?.id === id && next(), 550);
    }
  }

  /** The skip button: mark the count as complete, staying on this reading. */
  function completeCount() {
    if (!current || count >= current.repeat) return;
    clearTimeout(advanceTimer);
    counts[current.id] = current.repeat;
    buzz([18, 60, 18]);
  }

  /** Next button / swipe-left / space / →: count first, then move on. */
  function advance() {
    if (current && current.repeat > 1 && count < current.repeat) countUp();
    else {
      clearTimeout(advanceTimer);
      next();
    }
  }

  onMount(() => () => clearTimeout(advanceTimer));

  function restart() {
    clearProgress(session);
    counts = {};
    furthest = 0;
    unheard = [];
    go(0);
  }

  function onkeydown(e: KeyboardEvent) {
    if (sheet || panel || e.altKey || e.ctrlKey || e.metaKey) return;
    const onButton = (e.target as HTMLElement).closest('button');
    if (e.key === 'ArrowRight' || e.key === 'PageDown') advance();
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev();
    else if ((e.key === ' ' || e.key === 'Enter') && !onButton) {
      e.preventDefault();
      advance();
    } else return;
  }

  // Keep the browser chrome in tune with the session.
  $effect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const color = settings.theme === 'dark' ? '#131717' : session === 'pagi' ? '#3fb8f0' : '#5d3a9b';
    meta?.setAttribute('content', color);
  });

  const base = import.meta.env.BASE_URL;

  let toast = $state('');
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  function showToast(text: string) {
    toast = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = ''), 2200);
  }

  let panel = $state<'settings' | 'toc' | null>(null);

  function pick(i: number) {
    panel = null;
    go(i);
  }

  // Coming back to a session mid-way: say so, and offer to start over.
  let resumedAt = $state<number | null>(null);
  let resumeTimer: ReturnType<typeof setTimeout> | undefined;

  onMount(() => {
    if (history.state?.resumed && index !== null) {
      history.replaceState({ ...history.state, resumed: false }, '');
      resumedAt = index + 1;
      resumeTimer = setTimeout(() => (resumedAt = null), 6000);
    }
    return () => clearTimeout(resumeTimer);
  });

  function startOver() {
    resumedAt = null;
    restart();
  }

  let sheet = $state<ShareItem[] | null>(null);

  /** Opens the share sheet: the reading on screen (or the finished session), or the app itself. */
  function shareCurrent() {
    const appUrl = location.origin + base;
    const label = sessionLabel[session];
    const here: ShareItem = current
      ? {
          tab: 'Bacaan ini',
          card: { kind: 'reading', session, label, ...current },
          name: `${session}-${index! + 1}`,
          caption: `${current.title} · ${label}\n${appUrl}`,
        }
      : {
          tab: 'Selesai',
          card: { kind: 'finish', session, label },
          name: `${session}-selesai`,
          caption: `Alhamdulillah, ${label.toLowerCase()} sudah selesai dibaca. Yuk, baca dzikir pagi dan petang bersama:\n${appUrl}`,
        };
    const app: ShareItem = {
      tab: 'Aplikasi',
      card: { kind: 'app', session },
      name: 'dzikir-pagi-petang',
      caption: `Dzikir Pagi & Petang: tidak perlu instal, langsung pakai di browser.\nGratis, tanpa iklan, bisa dipakai offline.\n${appUrl}`,
      link: appUrl,
    };
    sheet = [here, app];
  }

  // A surah opens with the basmalah; it gets its own line above the verses.
  const BASMALAH = /^(بِسْمِ\s+اللَّهِ\s+الرَّحْمَنِ\s+الرَّحِيمِ)\s*٠?\s*/;
  const split = $derived.by(() => {
    const m = current?.arabic.match(BASMALAH);
    return m ? { basmalah: m[1], text: current!.arabic.slice(m[0].length) } : { basmalah: null, text: current?.arabic ?? '' };
  });

  const isShort = $derived(split.text.length < 110);

  // Phrases highlighted in step with the recitation (see Dzikir.sync).
  const phrases = $derived.by(() => {
    const sync = current?.sync;
    if (!sync) return null;
    const ar = current!.arabic.split('٠').map((s) => s.trim());
    const la = current!.latin.split(/(?<=[.,;!?])\s+/);
    if (ar.length !== sync.length || la.length !== sync.length) return null;
    const parts = sync.length === 1 ? [current!.translation] : current!.translationParts;
    const tr = parts?.length === sync.length ? parts : null;
    return { ar, la, tr, sync };
  });

  const spoken = $derived.by(() => {
    if (!recitation.position || !phrases) return -1;
    const { clip, time } = recitation.position;
    let at = -1;
    phrases.sync.forEach(([c, t], i) => {
      if (c < clip || (c === clip && t <= time)) at = i;
    });
    return at;
  });

  // Follow the recitation: when the highlighted Arabic phrase drifts out of the
  // comfortable middle of the view, glide it back to about a quarter down.
  // A reader who scrolls by hand is left alone for a few seconds.
  let handScrolledAt = 0;
  const noteHandScroll = () => (handScrolledAt = performance.now());

  $effect(() => {
    const el = scroller;
    if (!el) return;
    const opts = { passive: true };
    el.addEventListener('wheel', noteHandScroll, opts);
    el.addEventListener('touchmove', noteHandScroll, opts);
    el.addEventListener('click', jumpToPhrase);
    return () => {
      el.removeEventListener('wheel', noteHandScroll);
      el.removeEventListener('touchmove', noteHandScroll);
      el.removeEventListener('click', jumpToPhrase);
    };
  });

  // Tapping a phrase plays the recitation from that phrase. Delegated from the
  // scroller; keyboard users still have the play button.
  function jumpToPhrase(e: MouseEvent) {
    const el = (e.target as Element).closest<HTMLElement>('.phrase[data-i]');
    if (!el || !phrases || getSelection()?.toString()) return;
    const [clip, at] = phrases.sync[Number(el.dataset.i)];
    handScrolledAt = 0;
    playFrom(clip, at);
  }

  $effect(() => {
    if (spoken < 0 || !scroller) return;
    if (performance.now() - handScrolledAt < 4000) return;
    const el = scroller.querySelector<HTMLElement>('.arabic .phrase.spoken');
    if (!el) return;
    const view = scroller.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const top = box.top - view.top;
    const bottom = box.bottom - view.top;
    if (top >= view.height * 0.1 && bottom <= view.height * 0.75) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollTo({
      top: scroller.scrollTop + top - view.height * 0.25,
      behavior: still ? 'auto' : 'smooth',
    });
  });
</script>

<!-- The phrase separator: a small eight-pointed star, drawn so it looks the same in every Arabic typeface. -->
{#snippet mark(closing = false)}<span class="mark" class:closing aria-hidden="true"
    ><svg viewBox="0 0 24 24"
      ><rect x="5" y="5" width="14" height="14" rx="1" /><rect
        x="5"
        y="5"
        width="14"
        height="14"
        rx="1"
        transform="rotate(45 12 12)"
      /><circle cx="12" cy="12" r="2.2" /></svg
  ></span
>{/snippet}

<svelte:window {onkeydown} />

<div class="reader" data-session={session} style="--scale: {settings.scale}">
  <div class="bg {session}" aria-hidden="true">
    <div class="sky"></div>
    <div class="orb one"></div>
    <div class="orb two"></div>
    <div class="stage"><Scene kind={session} /></div>
  </div>

  <article class="panel">
    <header class="head">
      <div class="toolbar">
        <button class="icon" onclick={goHome} aria-label="Beranda" title="Beranda">
          <House size={18} />
        </button>
        <span class="eyebrow" title={sessionLabel[session]}
          ><span class="eyebrow-full">{sessionLabel[session]}</span><span class="eyebrow-short"
            >{session === 'pagi' ? 'Pagi' : 'Petang'}</span
          ></span
        >
        <div class="tools">
          <button class="icon" onclick={shareCurrent} aria-label="Bagikan" title="Bagikan">
            <Share2 size={18} />
          </button>
          <button
            class="icon"
            onclick={zoomOut}
            disabled={settings.scale <= SCALE_MIN}
            aria-label="Perkecil tulisan"
            title="Perkecil tulisan"
          >
            <ZoomOut size={18} />
          </button>
          <button
            class="icon"
            onclick={zoomIn}
            disabled={settings.scale >= SCALE_MAX}
            aria-label="Perbesar tulisan"
            title="Perbesar tulisan"
          >
            <ZoomIn size={18} />
          </button>
          <button
            class="icon"
            onclick={toggleTheme}
            aria-label={settings.theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
            title={settings.theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
          >
            {#if settings.theme === 'dark'}<Sun size={18} />{:else}<Moon size={18} />{/if}
          </button>
          {#if fullscreen.supported}
            <button
              class="icon"
              onclick={toggleFullscreen}
              aria-label={fullscreen.active ? 'Keluar dari layar penuh' : 'Layar penuh'}
              title={fullscreen.active ? 'Keluar dari layar penuh' : 'Layar penuh'}
            >
              {#if fullscreen.active}<Minimize size={18} />{:else}<Maximize size={18} />{/if}
            </button>
          {/if}
          <button class="icon" onclick={() => (panel = 'settings')} aria-label="Pengaturan" title="Pengaturan">
            <Settings size={18} />
          </button>
        </div>
      </div>

      <div class="titleblock">
        <h1>{current ? current.title : 'Alhamdulillah'}</h1>
        {#if current}
          <span class="repeat">{current.repeatLabel}</span>
        {/if}
      </div>

      <div class="progress">
        <div class="track" aria-hidden="true">
          <div class="fill" style="width: {(position / total) * 100}%"></div>
        </div>
        <button
          class="step"
          onclick={() => (panel = 'toc')}
          aria-label="Bacaan {position} dari {total}. Buka daftar bacaan"
          title="Daftar bacaan"
        >
          <List size={15} />
          <span><b>{position}</b> / {total}</span>
        </button>
      </div>
    </header>

    <div
      class="scroller"
      bind:this={scroller}
      use:swipe={{ onleft: advance, onright: prev }}>
      {#key index}
        <div class="page" in:fly={{ x: 36 * direction, duration: 280, opacity: 0 }}>
          {#if current}
            {#if current.audio || listening}
              <div class="listen">
                <button class="auto" class:on={listening} aria-pressed={listening} onclick={toggleListening}>
                  <Headphones size={15} strokeWidth={2.4} /> Putar otomatis
                </button>
                {#if current.audio}<AudioPlayer />{/if}
              </div>
            {/if}

            {#if phrases}
              {@const first = split.basmalah ? 1 : 0}
              {#if split.basmalah}
                <p class="arabic basmalah" lang="ar" dir="rtl">
                  <span class="phrase" data-i="0" class:spoken={spoken === 0}><span class="ink">{phrases.ar[0]}</span></span>
                </p>
              {/if}
              <p class="arabic" class:short={isShort} lang="ar" dir="rtl">
                {#each phrases.ar as part, i (i)}{#if i >= first}{#if i > first}{' '}{@render mark()}{' '}{/if}<span
                      class="phrase"
                      data-i={i}
                      class:spoken={spoken === i}><span class="ink">{part}</span></span
                    >{/if}{/each}{#if phrases.ar.length - first > 1}{@render mark(true)}{/if}
              </p>

              {#if settings.showLatin}
                <section class="block">
                  <h2>Transliterasi</h2>
                  <p class="latin">
                    {#each phrases.la as part, i (i)}{#if i > 0}{' '}{/if}<span class="phrase" data-i={i} class:spoken={spoken === i}
                        >{part}</span
                      >{/each}
                  </p>
                </section>
              {/if}
            {:else}
              {#if split.basmalah}
                <p class="arabic basmalah" lang="ar" dir="rtl">{split.basmalah}</p>
              {/if}
              <p class="arabic" class:short={isShort} lang="ar" dir="rtl">
                {#each split.text.split('٠') as part, i (i)}{#if i > 0}{' '}{@render mark()}{' '}{/if}<span class="part">{part.trim()}</span>{/each}{#if split.text.includes('٠')}{@render mark(true)}{/if}
              </p>

              {#if settings.showLatin}
                <section class="block">
                  <h2>Transliterasi</h2>
                  <p class="latin">{current.latin}</p>
                </section>
              {/if}
            {/if}

            {#if settings.showTranslation}
              <section class="block">
                <h2>Artinya</h2>
                {#if phrases?.tr}
                  <p class="translation">
                    {#each phrases.tr as part, i (i)}{#if i > 0}{' '}{/if}<span class="phrase" data-i={i} class:spoken={spoken === i}
                        >{part}</span
                      >{/each}
                  </p>
                {:else}
                  <p class="translation">{current.translation}</p>
                {/if}
              </section>
            {/if}

            {#if current.note}
              <section class="dalil">
                <h2>Catatan</h2>
                <p>{current.note}</p>
              </section>
            {/if}

            {#if current.benefit}
              <section class="dalil">
                <h2>Keutamaan</h2>
                <p>{current.benefit}</p>
              </section>
            {/if}

            <figure class="dalil">
              <h2>{current.source.startsWith('QS') ? 'Dalil' : 'Hadits'}</h2>
              <blockquote>
                {#each current.hadith as paragraph, i (i)}
                  <p>{paragraph}</p>
                {/each}
              </blockquote>
              <figcaption class="source">{current.source}</figcaption>
            </figure>
          {:else}
            <div class="finish" in:fade={{ duration: 300 }}>
              <p class="arabic short" lang="ar" dir="rtl">اَلْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِيْنَ</p>
              <p class="finish-text">
                {sessionLabel[session]} telah selesai dibaca. Semoga Allah menerima amal ibadah kita dan menjaga kita hingga
                {session === 'pagi' ? 'petang' : 'pagi'} nanti.
              </p>
              {#if unheardItems.length}
                <div class="unheard">
                  <p>Belum dibaca, karena belum ada audionya:</p>
                  {#each unheardItems as { item, i } (item.id)}
                    <button onclick={() => go(i)}>{i + 1}. {item.title}</button>
                  {/each}
                </div>
              {/if}
              <div class="finish-actions">
                <button class="btn primary" onclick={goHome}><House size={17} /> Kembali ke beranda</button>
                <button class="btn" onclick={shareCurrent}><Share2 size={17} /> Bagikan</button>
                <button class="btn" onclick={restart}><RotateCcw size={17} /> Ulangi dari awal</button>
                <button class="btn ghost" onclick={() => startSession(other)}>Buka {sessionLabel[other]}</button>
              </div>
            </div>
          {/if}
        </div>
      {/key}
    </div>

    <footer class="foot">
      <button class="nav" onclick={prev} disabled={index === 0} aria-label="Bacaan sebelumnya">
        <ChevronLeft size={20} />
        <span>Sebelumnya</span>
      </button>

      <div class="center">
        {#if current && current.repeat > 1}
          <Counter {count} target={current.repeat} onincrement={countUp} onreset={resetCount} onskip={completeCount} />
        {/if}
      </div>

      <button class="nav primary" onclick={advance} disabled={done} aria-label="Bacaan berikutnya">
        <span>{index === total - 1 ? 'Selesai' : 'Berikutnya'}</span>
        <ChevronRight size={20} />
      </button>
    </footer>

    {#if resumedAt}
      <div class="resume" role="status" transition:fade={{ duration: 180 }}>
        <span>Melanjutkan dari bacaan ke-{resumedAt}</span>
        <button onclick={startOver}>Mulai dari awal</button>
      </div>
    {/if}

    {#if panel === 'toc'}
      <TocSheet {items} current={index} {counts} visited={furthest} onpick={pick} onclose={() => (panel = null)} />
    {:else if panel === 'settings'}
      <SettingsSheet onclose={() => (panel = null)} />
    {/if}

    {#if sheet}
      <ShareSheet items={sheet} onclose={() => (sheet = null)} ontoast={showToast} />
    {/if}

    {#if toast}
      <div class="toast" role="status" transition:fade={{ duration: 180 }}>{toast}</div>
    {/if}
  </article>
</div>

<style>
  .reader {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    padding: max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right))
      max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left));
  }

  /* Grows out of the half tapped on home (see app.css). */
  .bg {
    view-transition-name: session;
    position: absolute;
    inset: 0;
    overflow: hidden;
  }

  /* The sky is taller than the screen and slowly rises and settles, so its
     colours shift; two soft glows drift across it. All of it moves by
     transform, so the blurred panel above needs no repaint of the gradient. */
  .sky {
    position: absolute;
    inset: -30% 0 0;
  }

  .pagi .sky {
    background: linear-gradient(#3f9fdc 0%, #4fb1e6 18%, #96d4f0 44%, #e9f3e0 70%, #fde9a8 100%);
  }

  .petang .sky {
    background: linear-gradient(#352062 0%, #4a2e78 18%, #8a4a8e 42%, #df6d86 70%, #f7a35c 100%);
  }

  .orb {
    position: absolute;
    width: 75vmax;
    height: 75vmax;
    border-radius: 50%;
    pointer-events: none;
  }

  .orb.one {
    top: -25vmax;
    left: -20vmax;
  }

  .orb.two {
    bottom: -30vmax;
    right: -25vmax;
  }

  .pagi .orb.one {
    background: radial-gradient(closest-side, rgb(255 246 200 / 0.75), transparent);
  }

  .pagi .orb.two {
    background: radial-gradient(closest-side, rgb(190 232 255 / 0.7), transparent);
  }

  .petang .orb.one {
    background: radial-gradient(closest-side, rgb(255 170 120 / 0.55), transparent);
  }

  .petang .orb.two {
    background: radial-gradient(closest-side, rgb(176 110 220 / 0.6), transparent);
  }

  @media (prefers-reduced-motion: no-preference) {
    .sky {
      animation: sky 26s ease-in-out infinite alternate;
    }

    .orb.one {
      animation: orb-one 34s ease-in-out infinite alternate;
    }

    .orb.two {
      animation: orb-two 41s ease-in-out infinite alternate;
    }
  }

  @keyframes sky {
    from { transform: translateY(0); }
    to { transform: translateY(18%); }
  }

  @keyframes orb-one {
    from { transform: translate(0, 0) scale(1); }
    to { transform: translate(45vw, 30vh) scale(1.2); }
  }

  @keyframes orb-two {
    from { transform: translate(0, 0) scale(1.1); }
    to { transform: translate(-50vw, -35vh) scale(0.9); }
  }

  /* The landscape sits along the bottom; the sky gradient fills the rest. */
  .stage {
    position: absolute;
    inset: auto 0 0;
    height: 55%;
  }

  :global([data-theme='dark']) .bg {
    filter: brightness(0.45) saturate(0.85);
  }

  /* ───── Panel ───── */

  .panel {
    view-transition-name: reader-card;
    position: relative;
    display: flex;
    flex-direction: column;
    width: min(100%, 760px);
    height: 100%;
    max-height: 980px;
    background: var(--surface);
    border: 1px solid rgb(255 255 255 / 0.4);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow);
    backdrop-filter: blur(14px) saturate(1.2);
    -webkit-backdrop-filter: blur(14px) saturate(1.2);
    overflow: hidden;
  }

  .toast {
    position: absolute;
    left: 50%;
    bottom: 104px;
    transform: translateX(-50%);
    padding: 9px 16px;
    border-radius: 999px;
    background: var(--text);
    color: var(--surface-solid, #fff);
    font-size: 0.85rem;
    font-weight: 600;
    white-space: nowrap;
    box-shadow: var(--shadow);
    pointer-events: none;
    z-index: 25;
  }

  :global([data-theme='dark']) .panel {
    border-color: rgb(255 255 255 / 0.06);
  }

  /* ───── Header ───── */

  .head {
    padding: 10px 14px 14px;
    border-bottom: 1px solid var(--line);
  }

  .toolbar {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .eyebrow {
    flex: 1;
    min-width: 0;
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--accent);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .eyebrow-short {
    display: none;
  }

  @media (max-width: 400px) {
    .eyebrow-full {
      display: none;
    }
    .eyebrow-short {
      display: inline;
    }
  }

  .tools {
    display: flex;
    gap: 2px;
  }

  .icon {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border: 0;
    border-radius: 11px;
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
    transition:
      background-color 0.15s,
      color 0.15s;
  }

  .icon:hover:not(:disabled) {
    background: var(--accent-soft);
    color: var(--accent);
  }

  .icon:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .titleblock {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 12px;
    row-gap: 4px;
    margin: 6px 4px 12px;
  }

  h1 {
    margin: 0;
    font-size: clamp(1.25rem, 1.05rem + 0.9vw, 1.6rem);
    line-height: 1.2;
    font-weight: 700;
    letter-spacing: -0.015em;
    text-wrap: balance;
  }

  .repeat {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--accent);
    background: var(--accent-soft);
    padding: 3px 10px;
    border-radius: 999px;
    white-space: nowrap;
  }

  .progress {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 0 4px;
  }

  .progress .track {
    flex: 1;
    height: 5px;
    border-radius: 999px;
    background: var(--line);
    overflow: hidden;
  }

  .fill {
    height: 100%;
    border-radius: inherit;
    background: var(--accent);
    transition: width 0.35s var(--ease);
  }

  .step {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    margin: -6px -8px -6px 0;
    padding: 0 8px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    font: inherit;
    font-size: 0.78rem;
    color: var(--text-faint);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    cursor: pointer;
  }

  .step:hover {
    background: var(--accent-soft);
    color: var(--accent);
  }

  .resume {
    position: absolute;
    left: 50%;
    bottom: 104px;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 5px 5px 16px;
    border-radius: 999px;
    background: var(--text);
    color: var(--surface-solid);
    font-size: 0.85rem;
    font-weight: 600;
    width: max-content;
    max-width: calc(100% - 24px);
    box-shadow: var(--shadow);
    z-index: 9;
  }

  .resume button {
    flex: none;
  }

  .resume button {
    height: 32px;
    padding: 0 12px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: var(--on-accent);
    font: inherit;
    font-size: 0.8rem;
    cursor: pointer;
  }

  .step b {
    color: var(--text);
    font-weight: 700;
  }

  /* ───── Content ───── */

  .listen {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    margin-bottom: 18px;
  }

  .auto {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 36px;
    padding: 0 13px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--text-muted);
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    transition:
      background-color 0.15s,
      color 0.15s;
  }

  .auto.on {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent);
  }

  .scroller {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    touch-action: pan-y;
    scrollbar-width: thin;
    scrollbar-color: var(--line) transparent;
  }

  .page {
    padding: clamp(20px, 4vw, 36px) clamp(18px, 4.5vw, 44px) 32px;
  }

  .arabic {
    margin: 0 0 28px;
    font-family: var(--font-arabic);
    font-size: calc(clamp(1.75rem, 1.45rem + 1.4vw, 2.3rem) * var(--scale));
    line-height: 2.15;
    text-align: right;
    color: var(--text);
    word-spacing: 0.04em;
  }

  .arabic.short {
    text-align: center;
  }

  /* The verse/phrase separator (٠ in the data), drawn as a small eight-pointed
     star in the accent colour, centred on the line. */
  .mark {
    display: inline-block;
    width: 0.62em;
    height: 0.62em;
    vertical-align: middle;
    color: var(--accent);
    margin-inline: 0.04em;
  }

  .mark svg {
    display: block;
    width: 100%;
    height: 100%;
    fill: color-mix(in srgb, currentColor 14%, transparent);
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linejoin: round;
  }

  .mark circle {
    fill: currentColor;
    stroke: none;
  }

  /* The closing mark must not be left alone on a line. The last phrase keeps
     room for it, and the mark itself takes no width, so it never wraps. */
  .arabic > :global(:has(+ .closing)) {
    margin-inline-end: 0.9em;
  }

  .mark.closing {
    margin-inline-start: -0.67em;
  }

  .arabic.basmalah {
    margin-bottom: 14px;
    text-align: center;
  }

  /* The phrase being recited, marked like a yellow highlighter. The highlight is
     a background stroke only; padding on an inline box (cancelled by an equal
     negative margin sideways) does not change line height or flow, so the
     text never moves.

     The stroke is swept in the reading direction: it grows from the start of
     the phrase as recitation reaches it, and leaves by shrinking towards the
     end, so the mark appears to travel from one phrase to the next. This works
     because a transition follows the state being entered: the anchor side
     (background-position) flips instantly and only the width animates. */
  .phrase {
    --highlight: rgb(250 204 21 / 0.38);
    --from: 0%;
    --to: 100%;
    padding: 0.18em 0.14em;
    margin-inline: -0.14em;
    border-radius: 0.3em;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
    background-image: linear-gradient(var(--highlight), var(--highlight));
    background-repeat: no-repeat;
    background-size: 0% 100%;
    background-position: var(--to) 0;
    transition:
      background-size 0.4s var(--ease),
      background-position 0s;
  }

  .phrase.spoken {
    background-size: 100% 100%;
    background-position: var(--from) 0;
    transition:
      background-size 0.5s var(--ease),
      background-position 0s;
  }

  /* Each phrase can be tapped to play the recitation from there. */
  .phrase {
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  @media (hover: hover) {
    .phrase:not(.spoken):hover {
      background-color: rgb(250 204 21 / 0.12);
    }
  }

  :global(:root[data-theme='dark']) .phrase {
    --highlight: rgb(250 204 21 / 0.24);
  }

  /* Arabic reads right to left, and its harakat sit well above and below the
     font's content box, so the box is stretched to take them in. The line
     height (2.15) leaves room. */
  .arabic .phrase {
    --from: 100%;
    --to: 0%;
    padding-block: 0.36em 0.42em;
  }

  /* A phrase that wraps can have its line boxes overlap where the stretched
     padding meets, and a see-through yellow would show darker there. So the
     Arabic highlight is solid (the same yellow, pre-mixed with the card), and
     the letters and verse marks are lifted above every highlight so no harakat
     disappear under the next line's box. */
  .arabic .phrase {
    --highlight: color-mix(in srgb, rgb(250 204 21) 38%, var(--surface-solid));
  }

  :global(:root[data-theme='dark']) .arabic .phrase {
    --highlight: color-mix(in srgb, rgb(250 204 21) 24%, var(--surface-solid));
  }

  @media (hover: hover) {
    .arabic .phrase:not(.spoken):hover {
      background-color: color-mix(in srgb, rgb(250 204 21) 12%, var(--surface-solid));
    }
  }

  .arabic .ink,
  .arabic .mark {
    position: relative;
  }

  @media (prefers-reduced-motion: reduce) {
    .phrase,
    .phrase.spoken {
      transition: none;
    }
  }

  .block {
    margin-top: 20px;
  }

  h2 {
    margin: 0 0 6px;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-faint);
  }

  .latin,
  .translation {
    margin: 0;
    font-size: calc(1rem * (0.55 + 0.45 * var(--scale)));
    line-height: 1.7;
  }

  .latin {
    font-style: italic;
    color: var(--accent);
  }

  .translation {
    color: var(--text);
  }

  .dalil {
    margin: 28px 0 0;
    padding-top: 20px;
    border-top: 1px solid var(--line);
  }

  .dalil blockquote {
    margin: 0;
    padding: 0;
  }

  .dalil p {
    margin: 0 0 0.75em;
    font-size: calc(0.92rem * (0.55 + 0.45 * var(--scale)));
    line-height: 1.75;
    color: var(--text-muted);
  }

  .source {
    margin: 12px 0 0;
    font-size: 0.8rem;
    color: var(--text-faint);
  }

  .source::before {
    content: '';
    display: inline-block;
    width: 18px;
    height: 1px;
    margin-right: 8px;
    vertical-align: middle;
    background: currentColor;
  }

  /* ───── Completion ───── */

  .finish {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding-top: clamp(16px, 8vh, 80px);
  }

  .finish .arabic {
    margin-bottom: 12px;
    color: var(--accent);
  }

  .finish-text {
    max-width: 34ch;
    margin: 0 0 28px;
    line-height: 1.7;
    color: var(--text-muted);
  }

  .unheard {
    width: min(100%, 340px);
    margin: 0 0 24px;
    font-size: 0.88rem;
  }

  .unheard p {
    margin: 0 0 6px;
    color: var(--text-muted);
  }

  .unheard button {
    display: block;
    width: 100%;
    padding: 9px 4px;
    border: 0;
    border-top: 1px solid var(--line);
    background: transparent;
    color: var(--accent);
    font-weight: 600;
    cursor: pointer;
  }

  .finish-actions {    display: flex;
    flex-direction: column;
    gap: 10px;
    width: min(100%, 300px);
  }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 46px;
    border-radius: 13px;
    border: 1px solid var(--line);
    background: var(--surface-solid);
    font-weight: 600;
    font-size: 0.92rem;
    cursor: pointer;
  }

  .btn.primary {
    background: var(--accent);
    border-color: transparent;
    color: var(--on-accent);
  }

  .btn.ghost {
    background: transparent;
    border-color: transparent;
    color: var(--accent);
  }

  /* ───── Footer ───── */

  .foot {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 10px;
    padding: 8px 14px;
    border-top: 1px solid var(--line);
  }

  /* As tall as the counter, also without one, so the bar never changes height. */
  .center {
    display: grid;
    place-items: center;
    height: 76px;
  }

  .nav {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 46px;
    padding: 0 14px;
    border: 1px solid var(--line);
    border-radius: 13px;
    background: var(--surface-solid);
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--text);
    cursor: pointer;
    justify-self: start;
    touch-action: manipulation;
    transition:
      background-color 0.15s,
      transform 0.1s;
  }

  .nav:active:not(:disabled) {
    transform: scale(0.97);
  }

  .nav.primary {
    justify-self: end;
    background: var(--accent);
    border-color: transparent;
    color: var(--on-accent);
  }

  .nav.primary:hover:not(:disabled) {
    background: var(--accent-strong);
  }

  .nav:disabled {
    opacity: 0.4;
    cursor: default;
  }

  @media (max-width: 400px) {
    .nav:not(.primary) {
      width: 48px;
      padding: 0;
      justify-content: center;
    }
    .nav:not(.primary) span {
      display: none;
    }
  }

  @media (max-width: 440px) {
    .tools {
      gap: 0;
    }
    .tools .icon,
    .toolbar > .icon {
      width: 34px;
    }
  }

  @media (min-width: 900px) {
    .reader {
      padding: 28px;
    }
  }
</style>
