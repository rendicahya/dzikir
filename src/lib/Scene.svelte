<script lang="ts">
  /**
   * Hand-drawn landscape for the home screen: a mosque on a hill at sunrise
   * (pagi) or sunset (petang), with mountains and mist behind it and a path to
   * its door. The morning has round trees, rice terraces and a pond; the evening
   * has date palms, garden lamps and lit windows. Everything is vector and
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

  const PUFF =
    'M-24 6 C-32 6 -32 -3 -24 -4 C-24 -12 -13 -15 -8 -10 C-5 -20 11 -21 14 -10 C21 -13 28 -6 25 -2 C31 0 29 6 23 6 Z';

  /** A row of small merlons along a parapet, from x0 to x1 with their feet on y. */
  function merlons(x0: number, x1: number, y: number) {
    let d = '';
    for (let x = x0; x <= x1 - 2.6; x += 5) d += `M${x} ${y}h2.6v-3h-2.6Z`;
    return d;
  }
</script>

{#snippet cloud(y: number, s: number, delay: number, dur: number)}
  <g class="drift" style="animation-duration: {dur}s; animation-delay: -{delay}s">
    <!-- The same puff twice: the lower copy peeks out as a sunlit edge. -->
    <g transform="translate(0 {y}) scale({s})">
      <path class="cloud-lit" transform="translate(0 1.6)" d={PUFF} />
      <path class="cloud" d={PUFF} />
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

{#snippet palm(x: number, y: number, s: number, delay: number)}
  <g transform="translate({x} {y}) scale({s})">
    <path class="trunk" d="M-2.6 8 C-1.6 -8 -0.6 -22 2.2 -36 L5 -35.4 C2.6 -22 2.2 -8 2.8 8 Z" />
    <g transform="translate(3.6 -36)">
      <g class="sway" style="animation-delay: -{delay}s">
        {#each [[-62, 1], [-28, 1], [6, 1], [38, 1], [-62, -1], [-28, -1], [6, -1], [38, -1]] as [r, m]}
          <path class={r === -28 ? 'leaf-hi' : 'leaf'} transform="scale({m} 1) rotate({r})" d="M0 0 C7 -6 17 -6 25 3 C17 -1 8 0 0 2 Z" />
        {/each}
        <circle class="date" cx="-2.4" cy="3.4" r="1.7" />
        <circle class="date" cx="2.2" cy="3.8" r="1.7" />
        <circle class="date" cx="0" cy="5.6" r="1.5" />
      </g>
    </g>
  </g>
{/snippet}

{#snippet lamp(x: number, y: number, s: number)}
  <g transform="translate({x} {y}) scale({s})">
    <ellipse cx="0" cy="1" rx="15" ry="3.6" fill="url(#lit-{kind})" />
    <circle class="halo" cx="0" cy="-20" r="13" fill="url(#lit-{kind})" />
    <path class="post" d="M-0.8 1 V-16 H0.8 V1 Z M-2.6 -16 H2.6 L2 -17.4 H-2 Z M-3 -23 H3 L0 -26.6 Z" />
    <path class="lantern" d="M-2 -17.4 L-2.6 -23 H2.6 L2 -17.4 Z" />
  </g>
{/snippet}

{#snippet tuft(x: number, y: number, s: number)}
  <path class="tuft" transform="translate({x} {y}) scale({s})" d="M-1.6 0 Q-2 -4 -5 -6 Q-1.6 -5 -0.4 -1 Q-0.4 -6 0.6 -9 Q1.6 -5 1 -1 Q2.4 -4.6 5.4 -5.4 Q2.8 -3.4 2 0 Z" />
{/snippet}

{#snippet flower(x: number, y: number, s: number, color: string)}
  <g transform="translate({x} {y}) scale({s})">
    <path class="stem" d="M0 0 Q0.6 -3 0 -6" />
    <path fill={color} d="M0 -10.2 a1.7 1.7 0 0 1 1.7 2.2 a1.7 1.7 0 0 1 -0.5 3 a1.7 1.7 0 0 1 -2.4 0 a1.7 1.7 0 0 1 -0.5 -3 a1.7 1.7 0 0 1 1.7 -2.2 Z" />
    <circle cx="0" cy="-7" r="1" fill="#f6c343" />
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
    <!-- Mist: a band that is thickest in the middle and melts away above and below. -->
    <linearGradient id="mist-{kind}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color={pagi ? '#fffdf0' : '#ffb59a'} stop-opacity="0" />
      <stop offset="0.6" stop-color={pagi ? '#fffdf0' : '#ffb59a'} stop-opacity={pagi ? 0.75 : 0.42} />
      <stop offset="1" stop-color={pagi ? '#fffdf0' : '#ffb59a'} stop-opacity="0" />
    </linearGradient>
    <linearGradient id="ground-{kind}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color={pagi ? '#93cf6b' : '#6d3f7c'} />
      <stop offset="0.75" stop-color={pagi ? '#67b558' : '#4f2f64'} />
    </linearGradient>
    {#if pagi}
      <radialGradient id="ray" gradientUnits="userSpaceOnUse" cx="322" cy="116" r="116">
        <stop offset="0.2" stop-color="#fffbe0" stop-opacity="0.75" />
        <stop offset="1" stop-color="#fffbe0" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fdf0bd" />
        <stop offset="0.45" stop-color="#bfe4ec" />
        <stop offset="1" stop-color="#74bfe2" />
      </linearGradient>
    {:else}
      <radialGradient id="lit-{kind}">
        <stop offset="0" stop-color="#ffd98c" stop-opacity="0.75" />
        <stop offset="1" stop-color="#ffb65c" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="meteor-tail" gradientUnits="userSpaceOnUse" x1="-34" y1="0" x2="0" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0" />
        <stop offset="1" stop-color="#fff" stop-opacity="0.95" />
      </linearGradient>
    {/if}
  </defs>

  {#if !pagi}
    <g class="stars">
      {#each [[30, 24, 0], [92, 52, 1.2], [148, 16, 2.1], [262, 30, 0.6], [300, 66, 1.7], [372, 20, 2.6], [210, 46, 3.1]] as [x, y, d]}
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

  {#if pagi}
    <!-- Soft rays fanning out from the sun -->
    <g class="rays" fill="url(#ray)">
      {#each [[-172, 7], [-150, 5], [-126, 8], [-98, 5], [-70, 7], [-40, 5], [-12, 7], [168, 5]] as [a, w]}
        <path transform="rotate({a} 322 116)" d="M322 116 L512 {116 - w * 2} V{116 + w * 2} Z" />
      {/each}
    </g>
  {:else}
    <!-- A thin crescent, its lit side towards the setting sun -->
    <path class="moon" transform="translate(360 72) rotate(24)" d="M4 -9 A9.5 9.5 0 1 0 4 9 A11.5 11.5 0 0 1 4 -9 Z" />
  {/if}

  <!-- Sun -->
  <g class="sun">
    <circle cx={pagi ? 322 : 80} cy={pagi ? 116 : 168} r="95" fill="url(#glow-{kind})" />
    <circle class="sun-core" cx={pagi ? 322 : 80} cy={pagi ? 116 : 168} r={pagi ? 24 : 30} />
  </g>

  <!-- Clouds -->
  {@render cloud(pagi ? 92 : 100, 1, 0, 130)}
  {@render cloud(pagi ? 112 : 124, 0.75, 50, 150)}
  {@render cloud(pagi ? 130 : 84, 0.6, 100, 170)}

  <!-- Mountains: the high side stands away from the sun -->
  <g transform={pagi ? undefined : 'matrix(-1 0 0 1 400 0)'}>
    <path class="mount-far" d="M-320 170 L-268 138 L-240 150 L-196 126 L-150 154 L-104 134 L-70 148 L-18 118 L10 134 L34 124 L84 154 L118 144 L168 166 L236 158 L300 168 L360 156 L430 166 L496 138 L540 152 L596 128 L650 152 L720 140 V260 H-320 Z" />
    <path class="mount-near" d="M-320 186 L-262 160 L-220 170 L-160 150 L-112 168 L-60 152 L-24 160 L20 146 L58 162 L92 156 L146 176 L220 172 L290 178 L350 168 L420 176 L470 158 L530 170 L584 154 L640 170 L720 158 V260 H-320 Z" />
  </g>
  <rect class="mist" x="-360" y="136" width="1120" height="44" fill="url(#mist-{kind})" />

  <!-- Birds: low behind the mosque, so they never cross the heading above -->
  <g class="flock">
    {@render bird(0, 118, 0)}
    {@render bird(16, 110, 0.25)}
    {@render bird(13, 128, 0.5)}
    {@render bird(30, 120, 0.15)}
  </g>

  <!-- Hills -->
  <path class="hill-far" d="M-320 176 Q-150 150 0 188 Q60 158 122 176 T246 168 T400 172 Q550 150 720 176 V260 H-320 Z" />
  <path class="hill-mid" d="M-320 196 Q-150 178 0 204 Q80 178 160 194 T320 188 T400 194 Q550 176 720 196 V260 H-320 Z" />
  <rect class="mist slow" x="-360" y="172" width="1120" height="34" fill="url(#mist-{kind})" />

  <!-- Mosque -->
  <!-- Shading is drawn on the right; in the morning the sun is on the right,
       so the (symmetric) building is mirrored to throw its shadow left. It is
       also scaled to 86% about its foot (200, 214) to keep the crescent clear
       of the heading above. -->
  <g class="mosque" transform={pagi ? 'matrix(-0.86 0 0 0.86 372 29.96)' : 'matrix(0.86 0 0 0.86 28 29.96)'}>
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
    <path class="roof-lit" d="M172 122 C168 104 184 92 200 84 C187 94 178 106 180 122 Z" />
    <path class="roof-hi" d="M183 113 C184 105 190 97 196 92" />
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
  {#if pagi}
    {@render tree(-90, 204, 1.2, 3.3)}
    {@render tree(-40, 210, 1.4, 0.4)}
    {@render tree(18, 212, 1.4, 0)}
    {@render tree(56, 208, 1.05, 1.3)}
    {@render tree(90, 212, 0.8, 2.2)}
    {@render tree(306, 212, 0.85, 0.7)}
    {@render tree(340, 206, 1.35, 1.9)}
    {@render tree(382, 210, 1.1, 2.8)}
    {@render tree(436, 200, 1.3, 1.1)}
    {@render tree(486, 198, 1.1, 2.4)}
  {:else}
    {@render palm(-96, 200, 1.3, 3.3)}
    {@render palm(-44, 206, 1.6, 0.4)}
    {@render palm(8, 212, 1.75, 0)}
    {@render palm(44, 208, 0.95, 1.3)}
    {@render palm(114, 208, 0.7, 2.2)}
    {@render palm(312, 208, 1.05, 0.7)}
    {@render palm(346, 204, 1.75, 1.9)}
    {@render palm(384, 206, 1.3, 2.8)}
    {@render palm(440, 198, 1.6, 1.1)}
    {@render palm(494, 196, 1.3, 2.4)}
  {/if}

  <!-- Ground, with a path winding up to the door -->
  <path fill="url(#ground-{kind})" d="M-320 206 Q-150 192 0 222 Q100 198 200 207 Q300 216 400 200 Q560 184 720 206 V260 H-320 Z" />
  {#if pagi}
    <!-- Rice terraces: flooded steps with rows of seedlings -->
    {#each [
      ['M-320 214 Q-120 202 0 223 Q48 214 100 215 Q118 216 112 222 Q104 227 84 227 Q30 226 0 231 Q-140 217 -320 225 Z', 'M-316 220 Q-120 209 0 227 Q48 220 104 220'],
      ['M-320 226 Q-140 218 0 232 Q40 227 112 228 Q134 229 128 235 Q120 240 94 240 Q40 238 0 241 Q-140 231 -320 237 Z', 'M-316 232 Q-140 225 0 237 Q50 232 120 233'],
      ['M-320 238 Q-140 232 0 242 Q50 240 118 241 Q142 242 136 249 L126 256 H-320 Z', 'M-316 244 Q-140 238 0 247 Q50 245 128 246'],
    ] as [bed, row]}
      <path class="bund" transform="translate(0 1.8)" d={bed} />
      <path class="paddy" d={bed} />
      <path class="rows" stroke-dasharray="1.6 3.4" d={row} />
      <path class="rows" stroke-dasharray="1.6 3.4" stroke-dashoffset="2.4" transform="translate(-3 -2.6)" d={row} />
    {/each}
    <!-- Pond -->
    <ellipse class="bank" cx="318" cy="231" rx="55" ry="11.5" />
    <ellipse cx="318" cy="230.4" rx="51" ry="9.4" fill="url(#water)" />
    <path class="glint" d="M296 227 H334 M306 231 H344 M286 234 H312 M322 236 H340" />
  {/if}
  <path class="path" d="M195.6 207 C192 217 214 222 206 231 C198 240 170 243 160 260 H214 C218 247 238 239 235 229 C231 219 206 216 204.4 207 Z" />
  {#if !pagi}
    <!-- Light spilling from the door and windows -->
    <ellipse cx="200" cy="212" rx="34" ry="8" fill="url(#lit-{kind})" />
    <ellipse cx="158" cy="210" rx="17" ry="4.5" fill="url(#lit-{kind})" />
    <ellipse cx="242" cy="212" rx="17" ry="4.5" fill="url(#lit-{kind})" />
    {@render lamp(178, 222, 0.8)}
    {@render lamp(228, 217, 0.72)}
    {@render lamp(146, 242, 1.15)}
    {@render lamp(250, 238, 1.05)}
  {/if}

  <!-- Nearest rise; its colour runs on below the scene -->
  <path class="front" d="M-320 250 Q-120 240 40 248 Q150 256 230 251 Q320 243 420 248 Q560 254 720 246 V261 H-320 Z" />
  {#each [[14, 250, 1], [62, 252, 0.8], [118, 254, 1], [262, 251, 0.9], [300, 249, 1.1], [372, 249, 0.9], [-60, 247, 1], [-170, 247, 1.1], [470, 252, 1], [590, 253, 1.1]] as [x, y, k]}
    {@render tuft(x, y, k)}
  {/each}
  {#if pagi}
    {#each [[366, 226, 1], [270, 237, 0.9], [262, 235, 0.7]] as [x, y, k]}
      {@render tuft(x, y, k)}
    {/each}
    {#each [[28, 252, 0.95, '#ffffff'], [38, 254, 0.75, '#f58fb0'], [104, 255, 0.85, '#ffffff'], [132, 256, 0.8, '#f58fb0'], [248, 253, 0.9, '#ffffff'], [286, 251, 0.8, '#f58fb0'], [348, 251, 1, '#ffffff'], [360, 253, 0.8, '#f58fb0'], [-110, 249, 1, '#ffffff'], [510, 254, 1, '#f58fb0']] as [x, y, k, c]}
      {@render flower(x as number, y as number, k as number, c as string)}
    {/each}
  {/if}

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
    --mount-far: #b7dbe0;
    --mount-near: #a3d0cd;
    --hill-far: #a6d2b3;
    --hill-mid: #82c07a;
    --front: #5aa94e;
    --path: #f1dfae;
    --tuft: #3f9148;
    --tree: #3e8f4f;
    --tree-hi: #5aab5c;
    --trunk: #6b5136;
    --wall: #fbf1dc;
    --wall-shade: #e6d3ae;
    --roof: #3c8a4f;
    --roof-shade: #2c6f3e;
    --roof-hi: #a9d98f;
    --roof-lit: #5aa556;
    --trim: #d4a94a;
    --door: #4f6a4a;
    --win: #6c8064;
    --sun: #fff6cf;
    --cloud: rgb(255 255 255 / 0.92);
    --cloud-lit: #ffe7a6;
    --bird: #2c5562;
  }

  .petang {
    --mount-far: #cf7492;
    --mount-near: #bd6a92;
    --hill-far: #a65f8c;
    --hill-mid: #7e4a7f;
    --front: #4a2b5e;
    --path: #a8708c;
    --tuft: #37204a;
    --tree: #5d3672;
    --tree-hi: #6e4282;
    --trunk: #3d2149;
    --wall: #f4d6bb;
    --wall-shade: #d9b096;
    --roof: #6b3a6e;
    --roof-shade: #532a57;
    --roof-hi: #e08f8c;
    --roof-lit: #a3546f;
    --trim: #f0b562;
    --door: #ffb95e;
    --win: #ffc768;
    --sun: #ffd58a;
    --cloud: #d9849c;
    --cloud-lit: #ffd9a0;
    --bird: #3b1f45;
  }

  .hill-far { fill: var(--hill-far); }
  .hill-mid { fill: var(--hill-mid); }
  .mount-far { fill: var(--mount-far); }
  .mount-near { fill: var(--mount-near); }
  .front { fill: var(--front); }
  .path { fill: var(--path); }
  .tuft { fill: var(--tuft); }
  .stem {
    fill: none;
    stroke: var(--tuft);
    stroke-width: 0.9;
  }
  .paddy { fill: #b9e08c; }
  .bund { fill: #6cb457; }
  .rows,
  .glint {
    fill: none;
    stroke-linecap: round;
  }
  .rows {
    stroke: #8ccb68;
    stroke-width: 2;
    stroke-linecap: butt;
  }
  .bank { fill: #57a34b; }
  .glint {
    stroke: #fff;
    stroke-width: 0.9;
    stroke-opacity: 0.75;
  }
  .moon { fill: #fff1cf; }
  .date { fill: #c9743f; }
  .post { fill: #2f1a3c; }
  .lantern { fill: #ffe2a0; }
  .wall { fill: var(--wall); }
  .roof { fill: var(--roof); }
  .wall-shade { fill: var(--wall-shade); }
  .roof-shade { fill: var(--roof-shade); }
  .trim { fill: var(--trim); }
  .roof-lit { fill: var(--roof-lit); }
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
  .cloud-lit { fill: var(--cloud-lit); }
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

    .rays {
      animation: rays 7s ease-in-out infinite alternate;
    }

    .mist {
      animation: mist 16s ease-in-out infinite alternate;
    }

    .mist.slow {
      animation-duration: 23s;
      animation-direction: alternate-reverse;
    }

    .glint {
      animation: twinkle 3.2s ease-in-out infinite alternate;
    }

    .halo {
      animation: flicker 4s ease-in-out infinite alternate;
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
    0% { transform: translate(-320px, 10px); }
    100% { transform: translate(720px, -8px); }
  }

  @keyframes fly-left {
    0% { transform: translate(720px, -8px); }
    100% { transform: translate(-320px, 10px); }
  }

  @keyframes flap {
    from { transform: scaleY(1); }
    to { transform: scaleY(-0.5); }
  }

  @keyframes glow {
    from { transform: scale(1); opacity: 0.92; }
    to { transform: scale(1.06); opacity: 1; }
  }

  @keyframes rays {
    from { opacity: 0.45; }
    to { opacity: 1; }
  }

  @keyframes mist {
    from { transform: translate(-36px, 2px); opacity: 0.7; }
    to { transform: translate(36px, -2px); opacity: 1; }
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
