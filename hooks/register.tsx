import type { EngineInterface, Register, ThemeSetArgs, ThemeSound, ThemeStyle, Timer } from 'claude-code'

import { languageOf, leftText, limitOf, resetText } from './limit'
import type { Limit } from './limit'
import { makeColors } from './make-colors.js'

// Cozy Snow: a little cabin at the edge of a pine wood, its window lit warm,
// pines strung with Christmas lights, in a light pixel-art style,
// while snow comes down. Frost-blue grays with an ember accent; an overcast
// snowy morning in light mode and a moonlit night in dark mode.

// ---------------------------------------------------------------- colors

const { theme, problems } = makeColors({
  label: 'Cozy Snow',
  roles: {
    accent: '#c8763c', // hearth ember
    danger: '#b23a48', // cranberry
    success: '#3f7d5c', // pine
    warning: '#c39a2e', // honey
    pro: '#7a6aa8', // twilight
  },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e4eaf1',
        'surface-1': '#ecf1f6',
        'surface-2': '#f5f8fb',
        'text-primary': '#1d2733',
        'text-secondary': '#3b4857',
        'text-muted': '#536172',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#131925',
        'surface-1': '#19202d',
        'surface-2': '#1f2735',
        'surface-3': '#242d3c',
        'text-primary': '#f1efe9',
        'text-secondary': '#cdd1d9',
        'text-muted': '#a5acb9',
      },
    },
  },
})

// Message colors per mode: the person's words on warm cocoa cream (or
// cabin wood at night), Claude's on a frosted card.
theme.inputs.light = {
  ...theme.inputs.light,
  'bg-user-message': '#f6e8d6',
  'text-user-message': '#3a2a1c',
  'bg-assistant-message': '#f8fafc',
  'text-assistant-message': '#1d2733',
}
theme.inputs.dark = {
  ...theme.inputs.dark,
  'bg-user-message': '#3a2b21',
  'text-user-message': '#f6e9d8',
  'bg-assistant-message': '#1c2330',
  'text-assistant-message': '#f1efe9',
}

// ---------------------------------------------------------------- scene

// A small seeded random, so the scene is the same every time it loads.
function seeded(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A light pixel-art feel: shapes are built from rows and columns on a grid.
const snap = (v: number, g: number) => Math.round(v / g) * g
const r1 = (n: number) => Math.round(n * 10) / 10

// One row of a stepped shape.
const row = (x: number, y: number, w: number, h: number) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}z`

// A stepped skyline: the ground under `top(x)`, in columns `g` wide.
function skyline(top: (x: number) => number, g: number): string {
  let d = 'M0 1000'
  for (let x = 0; x < 1600; x += g) {
    d += `V${snap(top(x + g / 2), g)}H${x + g}`
  }
  return d + 'V1000Z'
}

// Straight lines between points, for ridges.
function ridge(points: readonly (readonly [number, number])[]): (x: number) => number {
  return x => {
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1]!
      const [x1, y1] = points[i]!
      if (x <= x1) {
        return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
      }
    }
    return points[points.length - 1]![1]
  }
}

// A stepped triangle, its rows `g` tall.
function pxTri(cx: number, top: number, bot: number, half: number, g: number): string {
  const rows = Math.max(1, Math.round((bot - top) / g))
  let d = ''
  for (let r = 0; r < rows; r++) {
    const w = Math.max(g / 2, snap((half * (r + 1)) / rows, g / 2))
    d += row(cx - w, top + r * g, 2 * w, g)
  }
  return d
}

// A stepped disc.
function pxDisc(cx: number, cy: number, rad: number, g: number): string {
  let d = ''
  for (let y = -rad; y < rad; y += g) {
    const mid = y + g / 2
    const w = snap(Math.sqrt(Math.max(0, rad * rad - mid * mid)), g / 2)
    if (w > 0) {
      d += row(cx - w, cy + y, 2 * w, g)
    }
  }
  return d
}

// The snowflake: a 7 by 7 pixel sprite, drawn once and placed everywhere,
// so every flake is the same size.
const FLAKE_ROWS = ['...#...', '.#.#.#.', '..###..', '###.###', '..###..', '.#.#.#.', '...#...']
function flakeSprite(p: number): string {
  let d = ''
  const o = -3.5 * p
  FLAKE_ROWS.forEach((line, y) => {
    let x = 0
    while (x < line.length) {
      if (line[x] === '#') {
        let end = x
        while (line[end + 1] === '#') {
          end++
        }
        d += row(o + x * p, o + y * p, (end - x + 1) * p, p)
        x = end + 1
      } else {
        x++
      }
    }
  })
  return d
}

function flakes(rand: () => number, count: number): string {
  let out = ''
  for (let i = 0; i < count; i++) {
    out += `<use href="#f" x="${Math.round(rand() * 1600)}" y="${Math.round(rand() * 1000)}"/>`
  }
  return out
}

function stars(rand: () => number, count: number): string {
  let d1 = ''
  let d2 = ''
  let d3 = ''
  for (let i = 0; i < count; i++) {
    const s = rand() < 0.25 ? 4 : 2
    const r = row(snap(rand() * 1600, 2), snap(rand() * 520, 2), s, s)
    if (i % 3 === 0) d1 += r
    else if (i % 3 === 1) d2 += r
    else d3 += r
  }
  return `<path class="star tw1" d="${d1}"/><path class="star tw2" d="${d2}"/><path class="star" d="${d3}"/>`
}

// Christmas bulbs: small squares with a soft square glow around each,
// gathered into one path per color and twinkle, drawn by drawBulbs.
let BULBS: Record<string, string> = {}
function bulb(x: number, y: number, k: number): string {
  const c = `L${k % 4} T${(k * 7) % 3}`
  const bx = snap(x, 2)
  const by = snap(y, 2)
  BULBS[`${c} halo`] = (BULBS[`${c} halo`] ?? '') + row(bx - 6, by - 6, 12, 12)
  BULBS[c] = (BULBS[c] ?? '') + row(bx - 3, by - 3, 6, 6)
  return ''
}
function drawBulbs(): string {
  let halos = ''
  let lamps = ''
  for (const [c, d] of Object.entries(BULBS)) {
    if (c.endsWith('halo')) halos += `<path class="${c}" d="${d}"/>`
    else lamps += `<path class="${c}" d="${d}"/>`
  }
  return halos + lamps
}

const STAR_ROWS = ['..#..', '.###.', '#####', '.###.', '.#.#.']
function treeStar(cx: number, y: number): string {
  let d = ''
  const p = 4
  STAR_ROWS.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) {
      if (line[c] === '#') d += row(cx - 2.5 * p + c * p, y + r * p, p, p)
    }
  })
  return `<path class="topstar T0" d="${d}"/>`
}

// A three-tier pine with snow on its tips, a string of lights on each tier,
// and a star on top when `star` is set.
function pine(x: number, base: number, h: number, seed: number, star = false): string {
  const g = 6
  let body = ''
  let snow = ''
  let lights = ''
  for (let i = 0; i < 3; i++) {
    const top = snap(base - h + i * h * 0.24, g)
    const bot = snap(base - h * 0.08 - (2 - i) * h * 0.2, g)
    const half = h * 0.42 * (0.55 + i * 0.22)
    const rows = Math.max(2, Math.round((bot - top) / g))
    for (let r = 0; r < rows; r++) {
      const w = Math.max(g / 2, snap((half * (r + 1)) / rows, g / 2))
      const piece = row(x - w, top + r * g, 2 * w, g)
      if (r < rows * 0.3) snow += piece
      else body += piece
    }
    // A garland that droops across the lower part of the tier.
    const lr = Math.floor(rows * 0.72)
    const lw = (half * (lr + 1)) / rows
    const n = Math.max(3, Math.round((2 * lw) / 15))
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1)
      lights += bulb(x - lw * 0.82 + t * lw * 1.64, top + lr * g + 2 + Math.sin(Math.PI * t) * 7, seed + i * 5 + k)
    }
  }
  const tw = snap(h * 0.03, 2)
  const trunk = row(x - tw, snap(base - h * 0.1, 2), 2 * tw, snap(h * 0.1, 2))
  const topper = star ? treeStar(x, snap(base - h, 2) - 14) : ''
  return `<path class="trunk" d="${trunk}"/><path class="pine" d="${body}"/><path class="pinesnow" d="${snow}"/>${lights}${topper}`
}

// A line of small pines as one stepped silhouette.
function treeLine(rand: () => number, base: number, hMin: number, hMax: number, cls: string): string {
  const trees: [number, number][] = []
  for (let x = -20; x < 1620; x += 14 + rand() * 22) {
    trees.push([x, hMin + rand() * (hMax - hMin)])
  }
  const top = (x: number) => {
    let y = base
    for (const [tx, th] of trees) {
      const w = th * 0.3
      const dx = Math.abs(x - tx)
      if (dx < w) {
        y = Math.min(y, base - th * (1 - dx / w))
      }
    }
    return y
  }
  return `<path class="${cls}" d="${skyline(top, 6)}"/>`
}

// Passers-by: letter sprites, one path per letter, each letter a CSS class.
function sprite(rows: readonly string[], p: number): string {
  const paths: Record<string, string> = {}
  rows.forEach((line, y) => {
    for (const run of line.matchAll(/([a-z])\1*/g)) {
      const c = run[1]!
      paths[c] = (paths[c] ?? '') + row(run.index * p, y * p, run[0].length * p, p)
    }
  })
  return Object.entries(paths).map(([c, d]) => `<path class="v-${c}" d="${d}"/>`).join('')
}

const DEER = [
  '..........a..a.a',
  '..........aa.aa.',
  '...........aaa..',
  '...........bbb..',
  '...........bkbbn',
  '...........bbbb.',
  'w.........bbb...',
  '.bbbbbbbbbbbb...',
  '.bbbbbbbbbbbb...',
  '.bbbbbbbbbbb....',
  '.bbwwwwwwbbb....',
]
const LEGS_A = ['.l..l...l..l....', '.l..l...l..l....', '.l..l...l..l....', '.l..l...l..l....']
const LEGS_B = ['..ll.....ll.....', '..ll.....ll.....', '..l.l...l.l.....', '.l..l...l..l....']
const SLEIGH = [
  '.......rr...........',
  '......rrrr..........',
  '....wrrrrr..........',
  '......wwwww.........',
  '......fffkf.........',
  '......wwwww.........',
  '..gg..wwww..........',
  '.gggg.rwwrr.........',
  '.ggggrrrrrrf.......y',
  '.ggggkkykkk.......yy',
  '.sssssssssssssssssy.',
  '.ssssssssssssssssss.',
  '..ssssssssssssssss..',
  '....y....y....y.....',
  'yyyyyyyyyyyyyyyyyyyy',
]
const DEER_DEF =
  `<g id="deer">${sprite(DEER, 4)}<g transform="translate(0 44)"><g class="legA">${sprite(LEGS_A, 4)}</g><g class="legB">${sprite(LEGS_B, 4)}</g></g></g>`

// Feet at the origin, facing left, the way they walk.
const walker = (x: number, k: number) => `<use href="#deer" transform="translate(${x} ${-60 * k}) scale(${-k} ${k})"/>`
const DEER_WALK = `<g transform="translate(0 852)"><g class="walk">${walker(80, 1.25)}${walker(190, 0.85)}</g></g>`

const SANTA =
  `<g transform="translate(0 130)"><g class="fly"><g class="bob">` +
  `<path class="v-y tw1" d="${row(-24, 40, 4, 4)}${row(-60, 52, 4, 4)}${row(-100, 38, 4, 4)}"/>` +
  `<path class="v-y tw2" d="${row(-42, 28, 4, 4)}${row(-80, 24, 4, 4)}${row(-124, 50, 4, 4)}"/>` +
  `<path class="v-y" d="${row(76, 34, 210, 2)}"/>` +
  `${sprite(SLEIGH, 4)}<use href="#deer" x="96"/><use href="#deer" x="168"/><use href="#deer" x="240"/>` +
  `<path class="v-r" d="${row(300, 14, 8, 8)}"/>` +
  `</g></g></g>`

function buildScene(): string {
  const rand = seeded(1225)
  BULBS = {}
  const far = flakes(rand, 130)
  const mid = flakes(rand, 85)
  const near = flakes(rand, 45)

  const css = `
.sky0{stop-color:#b4c4d6}.sky1{stop-color:#e2e9f1}
.moon{fill:#fbf7ec;opacity:.55}.glow0{stop-color:#ffffff;stop-opacity:.55}.glow1{stop-color:#ffffff;stop-opacity:0}
.star{fill:#fff;opacity:0}
.mtn1{fill:#a6b9cc}.mtn1s{fill:#eef3f8}.mtn2{fill:#bfcedd}
.trees1{fill:#7f98ad}.trees2{fill:#5f7a8f}
.snowA{fill:#f6f9fc}.snowB{fill:#dde6ef}
.pine{fill:#2f4f4a}.pinesnow{fill:#f6f9fc}.trunk{fill:#5a4334}
.wall{fill:#7a4f34}.log{fill:#5e3b26}
.roof{fill:#4a3328}.roofsnow{fill:#fbfdff}.chim{fill:#6b4a3a}
.door{fill:#553524}.knob{fill:#e7b75f}
.win{fill:#ffcd78}.frame{fill:#553524}
.wglow0{stop-color:#ffc46b;stop-opacity:.6}.wglow1{stop-color:#ffc46b;stop-opacity:0}
.spill{opacity:.7}
.smoke{fill:#ffffff;opacity:.3}
.man{fill:#fbfdff}.manshade{fill:#dbe4ee}.coal{fill:#2b2b33}.carrot{fill:#e0782f}.arm{fill:#5a4334}.scarf{fill:#b23a48}
.L0{fill:#e8413c}.L1{fill:#f2b632}.L2{fill:#2fb36b}.L3{fill:#3b8de0}
.halo{fill-opacity:.22}
.topstar{fill:#f5c542}
.flk{fill:#ffffff;stroke:#8fa4ba;stroke-width:.5;stroke-opacity:.8}
.far{opacity:.65}.mid{opacity:.85}.near{opacity:1}
.v-a{fill:#6b4a33}.v-b{fill:#9a6b45}.v-l{fill:#6b4a33}.v-k{fill:#2b2b33}.v-n{fill:#2b2b33}.v-w{fill:#fbfdff}
.v-r{fill:#d23b3b}.v-f{fill:#f0c3a0}.v-g{fill:#8a6a3f}.v-s{fill:#8f2433}.v-y{fill:#e7b03c}
.legB{opacity:0}.walk{transform:translate(560px,0)}.fly{transform:translate(-400px,0)}
@media (prefers-color-scheme: dark){
.v-a{fill:#a5815f}.v-b{fill:#7d5638}.v-l{fill:#5c3f2b}.v-w{fill:#d5deea}
.sky0{stop-color:#0b111c}.sky1{stop-color:#1d2a3d}
.moon{fill:#f6ecd0;opacity:1}.glow0{stop-color:#f6ecd0;stop-opacity:.28}
.star{opacity:.8}
.mtn1{fill:#24324a}.mtn1s{fill:#5d6f8a}.mtn2{fill:#2c3d58}
.trees1{fill:#1c2a3b}.trees2{fill:#152131}
.snowA{fill:#a9b7cb}.snowB{fill:#8392aa}
.pine{fill:#13202a}.pinesnow{fill:#b7c4d6}.trunk{fill:#2a1f19}
.wall{fill:#4a2f20}.log{fill:#36211a}.roof{fill:#2b1e17}.roofsnow{fill:#c3cee0}.chim{fill:#3d2a21}
.door{fill:#2f1d13}.frame{fill:#2f1d13}
.wglow0{stop-color:#ffb653;stop-opacity:.75}
.spill{opacity:1}
.smoke{fill:#c7d0de;opacity:.2}
.man{fill:#c3cee0}.manshade{fill:#9fadc2}
.L0{fill:#ff6b5e}.L1{fill:#ffd166}.L2{fill:#5ee0a0}.L3{fill:#6cb8ff}
.halo{fill-opacity:.35}
.flk{fill:#eef2f9;stroke:none}
}
.fall1{animation:fall 38s linear infinite}
.fall2{animation:fall 25s linear infinite}
.fall3{animation:fall 16s linear infinite}
.sway1{animation:sway 9s ease-in-out infinite alternate}
.sway2{animation:sway 7s ease-in-out infinite alternate-reverse}
.sway3{animation:sway 5.5s ease-in-out infinite alternate}
@keyframes fall{from{transform:translate(0,0)}to{transform:translate(0,1000px)}}
@keyframes sway{from{transform:translate(-14px,0)}to{transform:translate(14px,0)}}
.tw1{animation:twinkle 7s ease-in-out infinite alternate}
.tw2{animation:twinkle 9s ease-in-out infinite alternate-reverse}
@keyframes twinkle{from{fill-opacity:1}to{fill-opacity:.35}}
.T0{animation:bulb 3.2s ease-in-out infinite alternate}
.T1{animation:bulb 4.1s ease-in-out infinite alternate-reverse}
.T2{animation:bulb 5s ease-in-out -2s infinite alternate}
@keyframes bulb{from{opacity:1}to{opacity:.45}}
.legA{animation:legs 1s steps(1) infinite}
.legB{animation:legs 1s steps(1) -.5s infinite}
@keyframes legs{0%{opacity:1}50%{opacity:0}100%{opacity:0}}
.walk{animation:walk 200s linear 15s infinite both}
@keyframes walk{0%{transform:translate(1640px,0)}24%{transform:translate(-240px,0)}100%{transform:translate(-240px,0)}}
.fly{animation:fly 290s linear 75s infinite both}
@keyframes fly{0%{transform:translate(-400px,20px)}4%{transform:translate(600px,-20px)}8%{transform:translate(1760px,-70px)}100%{transform:translate(1760px,-70px)}}
.bob{animation:bob 2.6s ease-in-out infinite alternate}
@keyframes bob{from{transform:translate(0,-5px)}to{transform:translate(0,5px)}}
.hearth{animation:hearth 4s ease-in-out infinite alternate}
@keyframes hearth{from{opacity:.8}to{opacity:1}}
.puff{animation:puff 10s ease-out infinite}
.p2{animation-delay:-3.3s}.p3{animation-delay:-6.6s}
@keyframes puff{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(-36px,-150px);opacity:0}}
`

  // The far range of hills and the wood behind the clearing.
  const peaks = [[0, 640], [120, 560], [210, 600], [330, 468], [432, 558], [540, 498], [660, 588], [762, 522], [882, 444], [1000, 558], [1110, 498], [1230, 582], [1338, 480], [1450, 558], [1600, 498]] as const
  const mountains =
    `<path class="mtn1" d="${skyline(ridge(peaks), 6)}"/>` +
    `<path class="mtn1s" d="${pxTri(330, 468, 504, 34, 6)}${pxTri(882, 444, 480, 36, 6)}${pxTri(1338, 480, 510, 30, 6)}"/>` +
    `<path class="mtn2" d="${skyline(x => 680 - 14 * Math.sin(x / 210) - 8 * Math.sin(x / 90), 6)}"/>`

  const woods = treeLine(rand, 735, 40, 80, 'trees1') + treeLine(rand, 770, 60, 110, 'trees2')

  // The deer walk between the two snow banks, so the front one hides their hooves.
  const ground =
    `<path class="snowB" d="${skyline(x => 798 + 16 * Math.sin(x / 260 + 0.6), 8)}"/>` +
    DEER_WALK +
    `<path class="snowA" d="${skyline(x => 862 + 18 * Math.sin(x / 300 + 1.3), 8)}"/>`

  const bigPines = pine(90, 906, 300, 0, true) + pine(216, 882, 210, 2) + pine(1544, 900, 270, 1, true) + pine(1050, 870, 150, 3)

  // The cabin, bottom right: a lit window and a string of lights on the eaves.
  let roof = ''
  let roofSnow = ''
  const roofRows = 15
  for (let r = 0; r < roofRows; r++) {
    const w = snap(10 + (120 * (r + 1)) / roofRows, 4)
    const piece = row(1322 - w, 684 + r * 6, 2 * w, 6)
    if (r < 6) roofSnow += piece
    else roof += piece
  }
  roofSnow += row(1186, 774, 272, 8) + row(1362, 664, 40, 8) + row(1308, 836, 84, 8)
  let eaveLights = ''
  for (let k = 0, x = 1196; x <= 1448; x += 18, k++) {
    eaveLights += bulb(x, 787 + (k % 2) * 2, k + 1)
  }
  const logs = row(1222, 782, 200, 3) + row(1222, 804, 200, 3) + row(1222, 826, 200, 3) + row(1222, 848, 200, 3)
  const frame = row(1312, 788, 76, 4) + row(1312, 832, 76, 4) + row(1312, 788, 4, 48) + row(1384, 788, 4, 48) + row(1348, 788, 4, 48) + row(1312, 811, 76, 3)

  const cabin =
    `<ellipse class="spill hearth" cx="1350" cy="884" rx="120" ry="22" fill="url(#wg)"/>` +
    `<rect class="chim" x="1368" y="672" width="28" height="70"/>` +
    `<rect class="smoke puff" x="1374" y="640" width="16" height="16"/>` +
    `<rect class="smoke puff p2" x="1374" y="640" width="16" height="16"/>` +
    `<rect class="smoke puff p3" x="1374" y="640" width="16" height="16"/>` +
    `<rect class="wall" x="1222" y="766" width="200" height="106"/>` +
    `<path class="log" d="${logs}"/>` +
    `<path class="roof" d="${roof}"/>` +
    `<path class="roofsnow" d="${roofSnow}"/>` +
    `<rect class="door" x="1240" y="808" width="44" height="64"/>` +
    `<rect class="knob" x="1274" y="840" width="4" height="4"/>` +
    `<circle class="hearth" cx="1350" cy="812" r="85" fill="url(#wg)"/>` +
    `<rect class="win hearth" x="1314" y="790" width="72" height="44"/>` +
    `<path class="frame" d="${frame}"/>` +
    eaveLights +
    `<path class="snowA" d="${row(1176, 872, 296, 32)}"/>`

  // A small snowman keeping watch.
  const snowman =
    `<path class="manshade" d="${row(1092, 908, 72, 6)}"/>` +
    `<path class="man" d="${pxDisc(1128, 884, 28, 4)}${pxDisc(1128, 838, 20, 4)}${pxDisc(1128, 804, 14, 4)}"/>` +
    `<path class="scarf" d="${row(1112, 814, 32, 6)}${row(1134, 820, 8, 18)}"/>` +
    `<path class="coal" d="${row(1121, 798, 4, 4)}${row(1131, 798, 4, 4)}${row(1126, 832, 4, 4)}${row(1126, 846, 4, 4)}"/>` +
    `<path class="carrot" d="${row(1128, 804, 8, 4)}${row(1136, 805, 6, 2)}"/>` +
    `<path class="arm" d="${row(1088, 826, 20, 3)}${row(1084, 820, 6, 6)}${row(1148, 826, 20, 3)}${row(1166, 818, 6, 8)}"/>`

  const layer = (sway: string, fall: string, depth: string, uses: string) =>
    `<g class="${sway}"><g class="${fall}"><g class="flk ${depth}">${uses}</g><g class="flk ${depth}" transform="translate(0 -1000)">${uses}</g></g></g>`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">` +
    `<style>${css}</style>` +
    `<defs>` +
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sky0"/><stop offset="1" class="sky1"/></linearGradient>` +
    `<radialGradient id="mg"><stop offset="0" class="glow0"/><stop offset="1" class="glow1"/></radialGradient>` +
    `<radialGradient id="wg"><stop offset="0" class="wglow0"/><stop offset="1" class="wglow1"/></radialGradient>` +
    `<path id="f" d="${flakeSprite(1.4)}"/>` +
    DEER_DEF +
    `</defs>` +
    `<rect width="1600" height="1000" fill="url(#sky)"/>` +
    stars(rand, 70) +
    `<circle cx="270" cy="170" r="170" fill="url(#mg)"/>` +
    `<path class="moon" d="${pxDisc(270, 170, 44, 6)}"/>` +
    SANTA +
    layer('sway1', 'fall1', 'far', far) +
    mountains +
    woods +
    ground +
    bigPines +
    cabin +
    drawBulbs() +
    snowman +
    layer('sway2', 'fall2', 'mid', mid) +
    layer('sway3', 'fall3', 'near', near) +
    `</svg>`
  )
}

const SCENE = buildScene()

// ---------------------------------------------------------------- sound

const SOUND: ThemeSound = {
  ambience: {
    reverb: 0.35,
    layers: [
      // Wind moving over the snow outside.
      { wave: 'pink', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 380, to: 900 }, tremolo: { hz: 0.07, depth: 0.55 } },
      // The low warm roar of the fire.
      { wave: 'brown', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 200 } },
      // Logs crackling.
      { wave: 'crackle', scatter: 2.5, gain: 0.09, attack: 0.002, release: 0.07, filter: { type: 'highpass', hz: 1400 } },
      // A wind chime on the porch, now and then.
      { wave: 'bell', notes: ['E6', 'G6', 'B6', 'D7', 'A6'], scatter: 0.05, gain: 0.035, attack: 0.005, release: 3, pan: 0.4 },
      // A far-off ho-ho-ho: one low note pulsed by the tremolo. 0.02 is the rarest
      // scatter allowed, so the rests (0) make it rarer: about once in four minutes.
      { wave: 'saw', notes: ['A2', 0, 0, 0, 0], scatter: 0.02, gain: 0.16, attack: 0.04, release: 2.2, glide: -3, filter: { type: 'bandpass', hz: 520 }, tremolo: { hz: 3, depth: 1 } },
    ],
  },
  cues: {
    send: { layers: [{ wave: 'triangle', notes: ['G4'], gain: 0.18, attack: 0.004, release: 0.18, filter: { type: 'lowpass', hz: 1800 } }] },
    tool: { layers: [{ wave: 'crackle', gain: 0.08, attack: 0.002, release: 0.05, filter: { type: 'highpass', hz: 2000 } }] },
    done: { reverb: 0.3, layers: [{ wave: 'bell', notes: ['G5', 'B5', 'D6'], step: 0.11, gain: 0.2, release: 1.4 }] },
    ask: { reverb: 0.2, layers: [{ wave: 'bell', notes: ['D6', 'A5'], step: 0.16, gain: 0.18, release: 1 }] },
    error: { layers: [{ wave: 'sine', notes: ['D4', 'Bb3'], step: 0.18, gain: 0.18, release: 0.6, filter: { type: 'lowpass', hz: 900 } }] },
    compact: { layers: [{ wave: 'pink', gain: 0.18, attack: 0.3, release: 1.2, filter: { type: 'bandpass', hz: 1800, to: 400 } }] },
    // Five notes, kept short: newer builds cap a cue's total rendered audio at 32s.
    click: { reverb: 0.25, layers: [{ wave: 'bell', notes: ['C5', 'E5', 'G5', 'A5', 'C6'], gain: 0.16, release: 1.1 }] },
  },
}

// ---------------------------------------------------------------- style

const STYLE: ThemeStyle = {
  Text: { fontFamily: ['serif'], fontSize: 15, lineHeight: 24 },
  Heading: { fontFamily: ['serif'], fontWeight: 'semibold' },
  // The person's message: a warm bubble with a cap of fresh snow on top.
  UserMessage: {
    color: 'text-user-message',
    backgroundColor: 'bg-user-message',
    paddingX: 16,
    paddingTop: 24,
    paddingBottom: 14,
    shadow: { y: 3, blur: 12, color: '#00000022' },
    fill: {
      vector: {
        viewBox: 96,
        slice: 32,
        paths: [
          { d: 'M16 10H80A16 16 0 0 1 96 26V80A16 16 0 0 1 80 96H16A16 16 0 0 1 0 80V26A16 16 0 0 1 16 10Z', color: 'bg-user-message' },
          { d: 'M2 24C1 15 7 8 15 9C19 3 28 2 33 6C39 2 47 2 52 6C58 2 67 2 72 6C78 3 87 4 90 11C95 13 97 19 95 25C91 21 86 21 82 23C78 20 72 21 68 23C63 20 57 21 52 23C47 20 41 21 36 23C31 20 25 21 20 23C15 20 9 21 6 24C5 24 3 24 2 24Z', color: '#f7fafd' },
        ],
      },
    },
  },
  // Claude's reply: a frosted card.
  AssistantMessage: {
    color: 'text-assistant-message',
    backgroundColor: 'bg-assistant-message',
    radius: 18,
    padding: 16,
    shadow: { y: 2, blur: 10, color: '#0000001a' },
  },
  ToolUse: { backgroundColor: 'surface-1', radius: 10, paddingX: 10, paddingY: 4 },
}

// No blur on the panels: frosting made the chat look blurry once side panes
// opened. A slightly stronger veil keeps the panels' text easy to read instead.
const BACKDROP = { scene: 'snowy-cabin', glass: { blur: 0, opacity: 0.82 } } as const

const FULL: ThemeSetArgs = { colors: theme, backdrop: BACKDROP, sound: SOUND, style: STYLE }
const PLAIN: ThemeSetArgs = { colors: theme, backdrop: BACKDROP }

// ---------------------------------------------------------------- cocoa mug

// The mug empties as the 5-hour Claude limit is used.
const COCOA = '#b07a56'
const LOW = '#d0606c'
const BAR = 5

async function look($: EngineInterface): Promise<{ limit: Limit | undefined; now: number }> {
  const [{ rateLimits }, now] = await Promise.all([$.session.usage(), $.clock.now()])
  return { limit: limitOf(rateLimits, now), now }
}

// Where the snow floats, in cells: above and below the message box's top edge,
// and out to its right, so a ball can fall past either side.
const SNOW_UP = 6
const SNOW_DOWN = 6

// ---------------------------------------------------------------- hooks

export const register: Register = (on, options) => {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
  let language = languageOf(options.language, undefined, timeZone)

  let isOverMug = false
  let refill: Timer | undefined

  // Claude reported new figures: draw again, and once more when the limit refills.
  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) {
      $.ui.invalidate('ui.render')
      const now = await $.clock.now()
      const limit = limitOf(e.rateLimits, now)
      refill?.cancel()
      refill = undefined
      if (limit?.resetsAt !== undefined && limit.resetsAt > now) {
        refill = $.clock.after(limit.resetsAt - now + 1000, () => $.ui.invalidate('ui.render'))
      }
    }
    return next(e)
  })

  // Just left of the model and usage. The desktop allows one line of text and
  // buttons here, no drawing, so the cup is a small one with a level beside it.
  on('ui.render', { component: 'SessionMode' }, async ($, e, next) => {
    const { limit } = await look($)
    if (limit === undefined) {
      return next(e)
    }
    if (e.surface === 'terminal') {
      const modes = [...e.props.modes, language === 'en' ? `☕ ${limit.left}% left` : `☕ %${limit.left} kaldı`]
      return next({ ...e, props: { ...e.props, modes } })
    }
    if (e.surface !== 'desktop') {
      return next(e)
    }

    const { Box, Button, Text } = $.ui.resolve(e)
    const full = limit.left === 0 ? 0 : Math.max(1, Math.round((limit.left / 100) * BAR))
    const tell = async () => {
      const seen = await look($)
      if (seen.limit !== undefined) {
        const lines = [leftText(seen.limit, language), resetText(seen.limit, seen.now, language)]
        $.ui.toast(lines.filter(l => l !== undefined).join(' · '))
      }
    }

    return (
      <Box>
        {e.props.modes.length > 0 && <Text dimColor>{e.props.modes.join(' & ')} </Text>}
        <Button key="cocoa" plain label={`${language === 'en' ? 'Cocoa mug' : 'Kakao kupası'}: ${leftText(limit, language)}`} onPress={tell}>
          <Text>☕ </Text>
          <Text color={limit.used >= 85 ? LOW : COCOA}>{'▰'.repeat(full)}</Text>
          <Text dimColor>{'▱'.repeat(BAR - full)}</Text>
        </Button>
      </Box>
    )
  })

  on('ui.message', { element: 'mug' }, ($, e, next) => {
    const data = e.data as { isOver?: unknown } | null
    const over = data?.isOver === true
    if (over !== isOverMug) {
      isOverMug = over
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    // Fall back step by step, so one refused part never costs the rest:
    // everything, then without sound, then colors and scene alone.
    // (The terminal draws no look at all; it gets the snow band instead.)
    const { sound: _sound, ...SILENT } = FULL
    let lastError: unknown
    for (const args of [FULL, SILENT, PLAIN] as ThemeSetArgs[]) {
      try {
        await $.theme.set(args)
        lastError = undefined
        break
      } catch (error) {
        lastError = error
      }
    }
    if (lastError !== undefined) {
      $.ui.log(`cozy-snow: ${String(lastError)}`)
    }

    // The mug speaks the language Claude is set to, where one is set.
    try {
      const row = (await $.config.list()).find(r => r.key === 'language')
      const found = languageOf(options.language, row?.value, timeZone)
      if (found !== language) {
        language = found
        $.ui.invalidate('ui.render')
      }
    } catch (error) {
      $.ui.log(`cozy-snow: ${String(error)}`, { to: 'debug' })
    }

    return next(e)
  })

  // The terminal's snow band above the prompt.
  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.hasSurvey || e.props.maxRows < 1) {
      return next(e)
    }
    const { Client } = $.ui.resolve(e)
    const rows = Math.min(3, e.props.maxRows)
    return <Client key="snowfall" module="./snow-band.tsx" props={{ rows }} width="100%" height={rows} />
  })

  // The desktop's cell beside the message box: the pixel mug, where the gutter
  // has room for it, and what floats from the cell. That is the mug's bubble and
  // the snow on the box, which takes no room and draws with no mug too.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop') {
      return next(e)
    }
    const { Box, Client, Text } = $.ui.resolve(e)
    const { maxColumns, floatRows, floatColumns } = e.props

    let seen: Awaited<ReturnType<typeof look>> | undefined
    try {
      seen = maxColumns >= 4 ? await look($) : undefined
    } catch (error) {
      $.ui.log(`cozy-snow: ${String(error)}`)
    }
    const limit = seen?.limit
    const isSnowy = floatRows >= SNOW_UP && floatColumns >= 24
    if (limit === undefined && !isSnowy) {
      return next(e)
    }

    const reset = limit === undefined || seen === undefined ? undefined : resetText(limit, seen.now, language)
    const cell = limit === undefined ? 0 : 4
    const gutter = Math.ceil(maxColumns)
    const past = Math.max(2, gutter - cell)
    const columns = Math.floor(floatColumns) + past
    const rows = SNOW_UP + SNOW_DOWN
    const drift = { ledge: SNOW_UP, width: Math.max(20, Math.floor(floatColumns) - 2 * gutter - 2), right: past + cell }

    return (
      <Box width={cell} height={cell === 0 ? 0 : 2}>
        {isSnowy && (
          <Box position="absolute" anchor="above" right={-past} bottom={-SNOW_DOWN} width={columns} height={rows}>
            <Client key="drift" module="./snow-drift.tsx" props={drift} width={columns} height={rows} />
          </Box>
        )}
        {limit !== undefined && isOverMug && floatRows >= 4 && (
          <Box
            position="absolute"
            anchor="above"
            right={0}
            flexDirection="column"
            borderStyle="round"
            backgroundColor="userMessageBackground"
          >
            <Text wrap="truncate-end">{leftText(limit, language)}</Text>
            {reset !== undefined && (
              <Text dimColor wrap="truncate-end">
                {reset}
              </Text>
            )}
          </Box>
        )}
        {limit !== undefined && <Client key="mug" module="./mug.tsx" props={{ used: limit.used }} width={4} height={2} />}
      </Box>
    )
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    return <Svg source={SCENE} alt="Snow falling on a little cabin in the pines, its window glowing warm" isInteractive />
  })
}
