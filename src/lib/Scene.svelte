<script lang="ts">
  /**
   * Hand-drawn landscape for the home screen: a mosque on a hill at sunrise
   * (pagi) or sunset (petang), with drifting clouds, a flock of birds, swaying
   * trees and either falling leaves or fireflies. Everything is vector and
   * CSS-animated, so it stays sharp and weighs a few KB.
   */
  let { kind }: { kind: 'pagi' | 'petang' } = $props();
  const pagi = $derived(kind === 'pagi');

  /** A pointed (ogee-ish) arch standing on (x, y), w wide and h tall. */
  function arch(x: number, y: number, w: number, h: number) {
    const top = y - h;
    const m = x + w / 2;
    return (
      `M${x} ${y}V${top + w * 0.6}C${x} ${top + w * 0.2} ${m - w * 0.12} ${top + w * 0.06} ${m} ${top}` +
      `C${m + w * 0.12} ${top + w * 0.06} ${x + w} ${top + w * 0.2} ${x + w} ${top + w * 0.6}V${y}Z`
    );
  }

  /** A row of small merlons along a parapet, from x0 to x1 with their feet on y. */
  function merlons(x0: number, x1: number, y: number) {
    let d = '';
    for (let x = x0; x <= x1 - 2.6; x += 5) d += `M${x} ${y}h2.6v-3h-2.6Z`;
    return d;
  }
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

{#snippet minaret(cx: number)}
  <!-- An Ottoman-style minaret: square base, two balconies, pencil cap. -->
  <rect class="wall" x={cx - 8} y="180" width="16" height="34" />
  <rect class="wall-shade" x={cx + 2} y="180" width="6" height="34" />
  <rect class="roof" x={cx - 9} y="177" width="18" height="3" />
  <rect class="wall" x={cx - 5.5} y="150" width="11" height="27" />
  <rect class="wall-shade" x={cx + 1.5} y="150" width="4" height="27" />
  <path class="roof-shade" d="M{cx - 5.5} 154 L{cx - 8.5} 149 H{cx + 8.5} L{cx + 5.5} 154 Z" />
  <rect class="roof" x={cx - 9} y="145" width="18" height="4" rx="0.6" />
  <rect class="wall" x={cx - 4.5} y="121" width="9" height="24" />
  <rect class="wall-shade" x={cx + 1} y="121" width="3.5" height="24" />
  <path class="roof-shade" d="M{cx - 4.5} 124 L{cx - 7} 120 H{cx + 7} L{cx + 4.5} 124 Z" />
  <rect class="roof" x={cx - 7.5} y="117" width="15" height="3.5" rx="0.6" />
  <rect class="wall" x={cx - 4} y="108" width="8" height="9" />
  <rect class="wall-shade" x={cx + 1} y="108" width="3" height="9" />
  <rect class="roof" x={cx - 5} y="105.5" width="10" height="2.5" rx="0.6" />
  <path class="roof" d="M{cx - 4.6} 106 L{cx} 82 L{cx + 4.6} 106 Z" />
  <path class="roof-shade" d="M{cx} 82 L{cx + 4.6} 106 H{cx + 1.2} Z" />
  <rect class="trim" x={cx - 0.5} y="74" width="1" height="9" />
  <circle class="trim" cx={cx} cy="79" r="1.3" />
  <circle class="trim" cx={cx} cy="75.5" r="0.9" />
  <path class="win" d="{arch(cx - 2.5, 200, 5, 9)} {arch(cx - 1.5, 172, 3, 8)} {arch(cx - 1.3, 140, 2.6, 7)}" />
{/snippet}

{#snippet wing(cx: number)}
  <!-- A side hall with its own small dome. -->
  <rect class="wall" x={cx - 8} y="155" width="16" height="9" />
  <rect class="wall-shade" x={cx + 2} y="155" width="6" height="9" />
  <path class="roof" d="M{cx - 9} 156 C{cx - 9} 146 {cx - 4} 141 {cx} 137.5 C{cx + 4} 141 {cx + 9} 146 {cx + 9} 156 Z" />
  <path class="roof-shade" d="M{cx} 137.5 C{cx + 4} 141 {cx + 9} 146 {cx + 9} 156 H{cx + 4} C{cx + 4} 148 {cx + 3} 142 {cx} 137.5 Z" />
  <rect class="trim" x={cx - 0.5} y="131" width="1" height="7" />
  <circle class="trim" cx={cx} cy="134" r="1" />
  <rect class="wall" x={cx - 16} y="166" width="32" height="48" />
  <rect class="wall-shade" x={cx - 16} y="167" width="32" height="2.5" />
  <rect class="roof" x={cx - 18} y="163" width="36" height="4" />
  <path class="roof" d={merlons(cx - 17.5, cx + 18, 163)} />
  <path class="win" d="{arch(cx - 11, 198, 7, 17)} {arch(cx + 4, 198, 7, 17)}" />
  <circle class="win" cx={cx} cy="176" r="2.2" />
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
    {#if !pagi}
      <linearGradient id="meteor-tail" gradientUnits="userSpaceOnUse" x1="-34" y1="0" x2="0" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0" />
        <stop offset="1" stop-color="#fff" stop-opacity="0.95" />
      </linearGradient>
    {/if}
  </defs>

  {#if !pagi}
    <g class="stars">
      {#each [[30, 24, 0], [92, 52, 1.2], [148, 16, 2.1], [262, 30, 0.6], [318, 58, 1.7], [372, 20, 2.6], [210, 46, 3.1]] as [x, y, d]}
        <circle cx={x} cy={y} r="1.3" style="animation-delay: -{d}s" />
      {/each}
    </g>

    <!-- Shooting stars: each streaks across for a moment, then waits out the
         rest of its long cycle. The group is rotated so the streak travels
         along its own x axis, down and to the left. -->
    {#each [[404, 16, 13, 3], [104, 4, 21, 14]] as [x, y, t, d]}
      <g transform="translate({x} {y}) rotate(152)">
        <g class="meteor" style="animation-duration: {t}s; animation-delay: {d}s">
          <path d="M-34 0H0" stroke="url(#meteor-tail)" />
          <circle r="1.1" />
        </g>
      </g>
    {/each}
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
  <!-- Shading is drawn on the right; in the morning the sun is on the right,
       so the (symmetric) building is mirrored to throw its shadow left. It is
       also scaled to 92% about its foot (200, 214) to keep the crescent clear
       of the heading above. -->
  <g class="mosque" transform={pagi ? 'matrix(-0.92 0 0 0.92 384 17.12)' : 'matrix(0.92 0 0 0.92 16 17.12)'}>
    {@render minaret(116)}
    {@render minaret(284)}
    {@render wing(152)}
    {@render wing(248)}

    <!-- main dome on its drum -->
    <rect class="wall" x="174" y="124" width="52" height="22" />
    <rect class="wall-shade" x="210" y="124" width="16" height="22" />
    <path
      class="win"
      d="{arch(179, 142, 4, 11)} {arch(187, 142, 4, 11)} {arch(195, 142, 4, 11)} {arch(203, 142, 4, 11)} {arch(211, 142, 4, 11)} {arch(219, 142, 4, 11)}"
    />
    <rect class="roof" x="172" y="121" width="56" height="3.5" rx="0.8" />
    <path class="roof" d="M172 122 C168 104 184 92 200 84 C216 92 232 104 228 122 Z" />
    <path class="roof-shade" d="M200 84 C216 92 232 104 228 122 H212 C216 106 210 92 200 84 Z" />
    <path class="roof-hi" d="M180 113 C181 104 188 96 195 91" />
    <rect class="trim" x="199.3" y="70" width="1.4" height="15" />
    <circle class="trim" cx="200" cy="80" r="2.2" />
    <circle class="trim" cx="200" cy="74.5" r="1.5" />
    <path class="trim" d="M202 61.42 A5 5 0 1 0 202 70.58 A4.7 4.7 0 0 1 202 61.42 Z" />

    <!-- prayer hall with its portal -->
    <rect class="wall" x="168" y="146" width="64" height="68" />
    <rect class="wall-shade" x="168" y="147" width="64" height="2.5" />
    <rect class="roof" x="166" y="143" width="68" height="4" />
    <path class="roof" d={merlons(166.5, 234, 143)} />
    <path class="trim" d="M182 214 V178 C182 167 191 160 200 155 C209 160 218 167 218 178 V214 Z" />
    <path class="wall-shade" d="M186 214 V179 C186 170 193 164 200 160 C207 164 214 170 214 179 V214 Z" />
    <path class="door" d="M192 214 V192 C192 187 196 184 200 182 C204 184 208 187 208 192 V214 Z" />
    <circle class="win" cx="200" cy="172" r="3" />
    <path class="win" d="{arch(172, 198, 6, 14)} {arch(222, 198, 6, 14)} {arch(173, 168, 4, 9)} {arch(223, 168, 4, 9)}" />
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
    --wall-shade: #e6d3ae;
    --roof: #3c8a4f;
    --roof-shade: #2c6f3e;
    --roof-hi: #6cb87c;
    --trim: #d4a94a;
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
    --wall-shade: #d9b096;
    --roof: #6b3a6e;
    --roof-shade: #532a57;
    --roof-hi: #8f5796;
    --trim: #f0b562;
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
  .wall-shade { fill: var(--wall-shade); }
  .roof-shade { fill: var(--roof-shade); }
  .trim { fill: var(--trim); }
  .roof-hi {
    fill: none;
    stroke: var(--roof-hi);
    stroke-width: 1.6;
    stroke-linecap: round;
  }
  .door { fill: var(--door); }
  .win { fill: var(--win); }
  .trunk { fill: var(--trunk); }
  .leaf { fill: var(--tree); }
  .leaf-hi { fill: var(--tree-hi); }
  .sun-core { fill: var(--sun); }
  .cloud { fill: var(--cloud); }
  .stars circle { fill: #fff; }

  /* Hidden unless animating, so reduced-motion users see no frozen streak. */
  .meteor {
    opacity: 0;
    fill: #fff;
    stroke-width: 1.4;
    stroke-linecap: round;
  }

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

    .meteor {
      animation: shoot 13s ease-out infinite backwards;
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

  @keyframes shoot {
    0% { transform: translateX(0); opacity: 0; }
    1% { opacity: 1; }
    5% { opacity: 0.9; }
    7% { transform: translateX(150px); opacity: 0; }
    100% { transform: translateX(150px); opacity: 0; }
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
