<script lang="ts">
  import Home from './lib/Home.svelte';
  import Reader from './lib/Reader.svelte';
  import { route } from './lib/router.svelte';
  import { sessionLabel } from './lib/data';
  import UpdateButton from './lib/UpdateButton.svelte';
  import InstallGuide from './lib/InstallGuide.svelte';
  import { install } from './lib/install.svelte';

  $effect(() => {
    document.title = route.session ? `${sessionLabel[route.session]} · Dzikir` : 'Dzikir Pagi & Petang';
  });
</script>

{#if route.session}
  {#key route.session}
    <Reader session={route.session} index={route.index} />
  {/key}
{:else}
  <Home />
{/if}

<UpdateButton home={!route.session} />

{#if install.guide}
  <InstallGuide />
{/if}
