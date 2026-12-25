<script lang="ts">
  import { ArrowLeft, ExternalLink, Moon, Sun } from '@lucide/svelte';
  import { goHome } from './router.svelte';

  const sources = [
    { site: 'Rumaysho.com', title: 'Kapan Waktu Dzikir Pagi dan Petang?', url: 'https://rumaysho.com/2288-kapan-waktu-dzikir-pagi-dan-petang.html' },
    { site: 'Rumaysho.com', title: 'Akhir Waktu Dzikir Petang', url: 'https://rumaysho.com/3584-akhir-waktu-dzikir-petang.html' },
    { site: 'KonsultasiSyariah.com', title: 'Batasan Waktu Dzikir Pagi Petang', url: 'https://konsultasisyariah.com/32215-batasan-waktu-dzikir-pagi-petang.html' },
  ];
</script>

<main class="page">
  <div class="column">
    <header>
      <button class="back" onclick={goHome} aria-label="Beranda" title="Beranda"><ArrowLeft size={21} /></button>
      <h1>Waktu Membaca Dzikir</h1>
    </header>

    <section class="card" data-session="pagi">
      <h2><Sun size={20} /> Dzikir Pagi</h2>
      <dl>
        <dt>Paling utama</dt>
        <dd>Setelah Subuh sampai matahari terbit</dd>
        <dt>Masih boleh</dt>
        <dd>Sampai menjelang Zuhur</dd>
      </dl>
    </section>

    <section class="card" data-session="petang">
      <h2><Moon size={20} /> Dzikir Petang</h2>
      <p>Ulama berbeda pendapat tentang waktunya:</p>
      <dl>
        <dt>Pendapat pertama</dt>
        <dd>Paling utama setelah Asar sampai Magrib, dan masih boleh sampai pertengahan malam</dd>
        <dt>Pendapat kedua</dt>
        <dd>Mulai Magrib sampai pertengahan malam; ini yang dipilih Rumaysho</dd>
      </dl>
      <p class="hint">Pertengahan malam adalah titik tengah antara Magrib dan Subuh.</p>
    </section>

    <p class="note">Lupa atau berhalangan di waktu utama? Dzikir masih bisa dibaca selama waktunya belum habis.</p>

    <blockquote>
      <p class="ar" lang="ar" dir="rtl">وَسَبِّحْ بِحَمْدِ رَبِّكَ قَبْلَ طُلُوعِ الشَّمْسِ وَقَبْلَ الْغُرُوبِ</p>
      <p>“Bertasbihlah dengan memuji Tuhanmu sebelum matahari terbit dan sebelum terbenam.”</p>
      <cite>QS. Qaf: 39</cite>
    </blockquote>

    <h3>Rujukan</h3>
    <ul>
      {#each sources as s (s.url)}
        <li>
          <a href={s.url} target="_blank" rel="noopener">
            <span><b>{s.title}</b><small>{s.site}</small></span>
            <ExternalLink size={16} />
          </a>
        </li>
      {/each}
    </ul>
  </div>
</main>

<style>
  .page {
    position: fixed;
    inset: 0;
    overflow-y: auto;
    background: var(--surface-solid);
    color: var(--text);
  }

  .column {
    max-width: 560px;
    margin: 0 auto;
    padding: max(10px, env(safe-area-inset-top)) 18px calc(28px + env(safe-area-inset-bottom));
    font-size: 0.94rem;
    line-height: 1.55;
  }

  header {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0 0 12px -10px;
  }

  .back {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    cursor: pointer;
  }

  h1 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 700;
  }

  .card {
    margin-bottom: 12px;
    padding: 16px;
    border-radius: var(--radius-md);
    background: var(--accent-soft);
  }

  h2 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 10px;
    font-size: 1.02rem;
    font-weight: 700;
    color: var(--accent);
  }

  p,
  dl,
  dd {
    margin: 0;
  }

  dt {
    margin-top: 10px;
    font-size: 0.8rem;
    color: var(--text-muted);
  }

  dd {
    font-weight: 600;
  }

  .hint {
    margin-top: 12px;
    font-size: 0.82rem;
    color: var(--text-muted);
  }

  .note {
    margin: 16px 0;
  }

  blockquote {
    margin: 20px 0;
    text-align: center;
  }

  .ar {
    font-family: var(--font-arabic);
    font-size: 1.4rem;
    line-height: 2;
    text-wrap: balance;
  }

  cite {
    font-size: 0.8rem;
    font-style: normal;
    color: var(--text-muted);
  }

  h3 {
    margin: 0;
    font-size: 0.86rem;
    color: var(--text-muted);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li + li {
    border-top: 1px solid var(--line);
  }

  a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    color: inherit;
    text-decoration: none;
  }

  a:hover b {
    text-decoration: underline;
  }

  a b,
  a small {
    display: block;
  }

  a b {
    font-size: 0.88rem;
    font-weight: 600;
  }

  a small {
    color: var(--text-muted);
  }

  a :global(svg) {
    flex: none;
    color: var(--text-muted);
  }
</style>
