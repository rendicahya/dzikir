<script lang="ts">
  import Home from './lib/Home.svelte';
  import Times from './lib/Times.svelte';
  import Reader from './lib/Reader.svelte';
  import { route } from './lib/router.svelte';
  import { sessionLabel } from './lib/data';
  import UpdateButton from './lib/UpdateButton.svelte';
  import InstallGuide from './lib/InstallGuide.svelte';
  import { install } from './lib/install.svelte';

  $effect(() => {
    if (route.page === 'waktu') document.title = 'Waktu Membaca Dzikir · Dzikir';
    else document.title = route.session ? `${sessionLabel[route.session]} · Dzikir` : 'Dzikir Pagi & Petang';
  });
</script>

{#if route.session}
  {#key route.session}
    <Reader session={route.session} index={route.index} />
  {/key}
{:else if route.page === 'waktu'}
  <Times />
{:else}
  <Home />
{/if}

<UpdateButton home={!route.session} />

{#if install.guide}
  <InstallGuide />
{/if}
