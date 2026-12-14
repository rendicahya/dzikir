<script lang="ts">
  /**
   * Hand-drawn landscape for the home screen: a mosque on a hill at sunrise
   * (pagi) or sunset (petang), with drifting clouds, a flock of birds, swaying
   * trees and either falling leaves or fireflies. Everything is vector and
   * CSS-animated, so it stays sharp and weighs a few KB.
   */
  let { kind }: { kind: 'pagi' | 'petang' } = $props();
  const pagi = $derived(kind === 'pagi');
</script>

{#snippet cloud(y: number, s: number, delay: number, dur: number)}
  <g class="drift" style="animation-duration: {dur}s; animation-delay: -{delay}s">
    <g transform="translate(0 {y}) scale({s})" class="cloud">
      <ellipse cx="0" cy="0" rx="26" ry="8" />
      <circle cx="-9" cy="-5" r="10" />
      <circle cx="5" cy="-9" r="12" />
      <circle cx="17" cy="-3" r="8" />
    </g>
  </g>
{/snippet}

{#snippet tree(x: number, y: number, s: number, delay: number)}
  <g transform="translate({x} {y}) scale({s})">
    <g class="sway" style="animation-delay: -{delay}s">
      <rect class="trunk" x="-1.8" y="-6" width="3.6" height="16" />
      <circle class="leaf" cx="0" cy="-17" r="11" />
      <circle class="leaf" cx="-9" cy="-9" r="8.5" />
      <circle class="leaf" cx="9" cy="-9" r="8.5" />
      <circle class="leaf-hi" cx="-3" cy="-21" r="5" />
    </g>
  </g>
{/snippet}

{#snippet bird(x: number, y: number, delay: number)}
  <g transform="translate({x} {y})">
    <path class="bird" style="animation-delay: -{delay}s" d="M-7 0 Q-3.5 -4.5 0 0 Q3.5 -4.5 7 0" />
  </g>
{/snippet}

<svg class="scene {kind}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <defs>
    <radialGradient id="glow-{kind}">
      <stop offset="0" stop-color={pagi ? '#fffbe6' : '#ffe1a0'} stop-opacity="1" />
      <stop offset="0.35" stop-color={pagi ? '#fff0b0' : '#ffb070'} stop-opacity="0.55" />
      <stop offset="1" stop-color={pagi ? '#ffe89a' : '#ff8a6a'} stop-opacity="0" />
    </radialGradient>
  </defs>

  {#if !pagi}
    <g class="stars">
      {#each [[30, 24, 0], [92, 52, 1.2], [148, 16, 2.1], [262, 30, 0.6], [318, 58, 1.7], [372, 20, 2.6], [210, 46, 3.1]] as [x, y, d]}
        <circle cx={x} cy={y} r="1.3" style="animation-delay: -{d}s" />
      {/each}
    </g>
  {/if}

  <!-- Sun -->
  <g class="sun">
    <circle cx={pagi ? 322 : 80} cy={pagi ? 116 : 168} r="95" fill="url(#glow-{kind})" />
    <circle class="sun-core" cx={pagi ? 322 : 80} cy={pagi ? 116 : 168} r={pagi ? 24 : 30} />
  </g>

  <!-- Clouds -->
  {@render cloud(pagi ? 38 : 70, 1, 0, 130)}
  {@render cloud(pagi ? 82 : 112, 0.75, 50, 150)}
  {@render cloud(pagi ? 120 : 40, 0.6, 100, 170)}

  <!-- Hills -->
  <path class="hill-far" d="M-320 176 Q-150 150 0 188 Q60 158 122 176 T246 168 T400 172 Q550 150 720 176 V260 H-320 Z" />
  <path class="hill-mid" d="M-320 196 Q-150 178 0 204 Q80 178 160 194 T320 188 T400 194 Q550 176 720 196 V260 H-320 Z" />

  <!-- Mosque -->
  <g class="mosque">
    <!-- minarets -->
    <rect class="wall" x="113" y="122" width="13" height="88" />
    <rect class="roof" x="110" y="142" width="19" height="4" rx="1" />
    <path class="roof" d="M111 123 Q119.5 104 128 123 Z" />
    <rect class="roof" x="118.6" y="96" width="1.8" height="10" />
    <rect class="wall" x="274" y="122" width="13" height="88" />
    <rect class="roof" x="271" y="142" width="19" height="4" rx="1" />
    <path class="roof" d="M272 123 Q280.5 104 289 123 Z" />
    <rect class="roof" x="279.6" y="96" width="1.8" height="10" />
    <path class="win" d="M117 160 v-6 a2.5 2.5 0 0 1 5 0 v6 Z M278 160 v-6 a2.5 2.5 0 0 1 5 0 v6 Z" />

    <!-- body -->
    <rect class="wall" x="140" y="160" width="120" height="52" />
    <rect class="roof" x="135" y="153" width="130" height="8" rx="1.5" />
    <path class="roof" d="M156 154 C156 124 180 112 200 99 C220 112 244 124 244 154 Z" />
    <rect class="roof" x="199" y="84" width="2" height="16" />
    <path class="roof" d="M204 72 A7 7 0 1 0 204 86 A5.4 5.4 0 1 1 204 72 Z" />
    <path class="door" d="M189 212 V188 Q200 172 211 188 V212 Z" />
    <path
      class="win"
      d="M151 190 v-10 a4 4 0 0 1 8 0 v10 Z M166 190 v-10 a4 4 0 0 1 8 0 v10 Z M226 190 v-10 a4 4 0 0 1 8 0 v10 Z M241 190 v-10 a4 4 0 0 1 8 0 v10 Z"
    />
  </g>

  <!-- Trees -->
  {@render tree(-90, 204, 1.2, 3.3)}
  {@render tree(-40, 210, 1.4, 0.4)}
  {@render tree(34, 214, 1.5, 0)}
  {@render tree(70, 208, 1.1, 1.3)}
  {@render tree(98, 214, 0.85, 2.2)}
  {@render tree(304, 212, 0.9, 0.7)}
  {@render tree(336, 206, 1.4, 1.9)}
  {@render tree(372, 212, 1.15, 2.8)}
  {@render tree(436, 200, 1.3, 1.1)}
  {@render tree(486, 198, 1.1, 2.4)}

  <!-- Ground -->
  <path class="ground" d="M-320 206 Q-150 192 0 222 Q100 198 200 207 Q300 216 400 200 Q560 184 720 206 V260 H-320 Z" />

  {#if pagi}
    <!-- Falling leaves -->
    {#each [[40, 186, 0, 9], [342, 182, 3.5, 10], [76, 192, 6, 8.5], [370, 190, 8, 11]] as [x, y, d, t]}
      <g transform="translate({x} {y})">
        <ellipse class="falling" rx="3" ry="1.5" style="animation-delay: -{d}s; animation-duration: {t}s" />
      </g>
    {/each}
  {:else}
    <!-- Fireflies -->
    {#each [[60, 226, 0], [130, 236, 1.4], [250, 230, 2.3], [330, 224, 0.8], [372, 240, 3]] as [x, y, d]}
      <g transform="translate({x} {y})">
        <circle class="firefly" r="1.6" style="animation-delay: -{d}s" />
      </g>
    {/each}
  {/if}

  <!-- Birds -->
  <g class="flock">
    {@render bird(0, pagi ? 64 : 88, 0)}
    {@render bird(16, pagi ? 56 : 80, 0.25)}
    {@render bird(13, pagi ? 74 : 98, 0.5)}
    {@render bird(30, pagi ? 66 : 90, 0.15)}
  </g>
</svg>

<style>
  .scene {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    /* The hills and trees run past the viewBox, so a short, wide stage shows
       more landscape at the sides instead of cropping the mosque. */
    overflow: hidden;
    pointer-events: none;
  }

  .pagi {
    --hill-far: #a6d2b3;
    --hill-mid: #82c07a;
    --ground: #67b558;
    --tree: #3e8f4f;
    --tree-hi: #5aab5c;
    --trunk: #6b5136;
    --wall: #fbf1dc;
    --roof: #3c8a4f;
    --door: #4f6a4a;
    --win: #6c8064;
    --sun: #fff6cf;
    --cloud: rgb(255 255 255 / 0.92);
    --bird: #2c5562;
  }

  .petang {
    --hill-far: #b46c8f;
    --hill-mid: #7e4a7f;
    --ground: #4a2b5e;
    --tree: #5d3672;
    --tree-hi: #6e4282;
    --trunk: #3d2149;
    --wall: #f4d6bb;
    --roof: #6b3a6e;
    --door: #4a2240;
    --win: #ffc768;
    --sun: #ffd58a;
    --cloud: rgb(255 196 176 / 0.6);
    --bird: #3b1f45;
  }

  .hill-far { fill: var(--hill-far); }
  .hill-mid { fill: var(--hill-mid); }
  .ground { fill: var(--ground); }
  .wall { fill: var(--wall); }
  .roof { fill: var(--roof); }
  .door { fill: var(--door); }
  .win { fill: var(--win); }
  .trunk { fill: var(--trunk); }
  .leaf { fill: var(--tree); }
  .leaf-hi { fill: var(--tree-hi); }
  .sun-core { fill: var(--sun); }
  .cloud { fill: var(--cloud); }
  .stars circle { fill: #fff; }

  .bird {
    fill: none;
    stroke: var(--bird);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .falling { fill: #8cc96c; }
  .firefly { fill: #ffe9a0; }

  @media (prefers-reduced-motion: no-preference) {
    .drift {
      animation: drift 150s linear infinite;
    }

    .sway {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: sway 4.5s ease-in-out infinite alternate;
    }

    .flock {
      animation: fly-right 40s linear -14s infinite;
    }

    .petang .flock {
      animation-name: fly-left;
      animation-duration: 46s;
    }

    .bird {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: flap 0.7s ease-in-out infinite alternate;
    }

    .sun {
      transform-box: fill-box;
      transform-origin: center;
      animation: glow 6s ease-in-out infinite alternate;
    }

    .stars circle {
      animation: twinkle 3.4s ease-in-out infinite alternate;
    }

    .falling {
      animation: fall 9s ease-in infinite;
    }

    .firefly {
      animation: float 4s ease-in-out infinite;
    }

    .petang .win {
      animation: flicker 5s ease-in-out infinite alternate;
    }
  }

  @keyframes drift {
    from { transform: translateX(-320px); }
    to { transform: translateX(720px); }
  }

  @keyframes sway {
    from { transform: rotate(-2.5deg); }
    to { transform: rotate(2.5deg); }
  }

  @keyframes fly-right {
    0% { transform: translate(-320px, 34px); }
    100% { transform: translate(720px, -36px); }
  }

  @keyframes fly-left {
    0% { transform: translate(720px, -20px); }
    100% { transform: translate(-320px, 36px); }
  }

  @keyframes flap {
    from { transform: scaleY(1); }
    to { transform: scaleY(-0.5); }
  }

  @keyframes glow {
    from { transform: scale(1); opacity: 0.92; }
    to { transform: scale(1.06); opacity: 1; }
  }

  @keyframes twinkle {
    from { opacity: 0.2; }
    to { opacity: 1; }
  }

  @keyframes fall {
    0% { transform: translate(0, 0) rotate(0deg); opacity: 0; }
    10% { opacity: 1; }
    50% { transform: translate(14px, 22px) rotate(200deg); }
    85% { opacity: 1; }
    100% { transform: translate(4px, 46px) rotate(400deg); opacity: 0; }
  }

  @keyframes float {
    0%, 100% { transform: translate(0, 0); opacity: 0.2; }
    50% { transform: translate(6px, -8px); opacity: 1; }
  }

  @keyframes flicker {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.8; }
  }
</style>
