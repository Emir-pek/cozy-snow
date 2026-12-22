// The snow on the message box: how it piles up, how the pointer rolls it into
// balls, how a ball drops off the side, and the storm that scatters it all.
// Numbers only, no drawing.
//
// Everything is counted in pixels of the pixel art (3 screen pixels each):
// x from the pile's left end, y upward from the top edge of the message box.

export type Ball = {
  x: number
  y: number
  vx: number
  vy: number
  mass: number
  turn: number
  isHeld: boolean
  /** Lying on the snow, not in the air. */
  isDown: boolean
  /** Making room for newer balls: it melts away. */
  isMelting: boolean
  /** Steps until the pointer may take it again. */
  rest: number
}
export type Speck = { x: number; y: number; vx: number; vy: number }
export type Pile = {
  /** Height of the snow in each column. */
  h: number[]
  /** The height each column grows back to. */
  goal: number[]
  flakes: Speck[]
  bits: Speck[]
  /** Snow the storm drives past. */
  gusts: Speck[]
  balls: Ball[]
  /** Where the pointer is, while it is over the snow's room. */
  at: { x: number; y: number } | undefined
  /** Steps until a new ball may start. */
  rest: number
  /** Steps until the next storm. */
  calm: number
  storm: { step: number; steps: number; dir: 1 | -1 } | undefined
}
/** The room around the box: `up` above its top edge, `down` below it. */
export type Room = { up: number; down: number }

const TOO_BIG = 320 // a ball this heavy falls apart into a heap
const PACK = 0.3 // how much of the snow taken stays in the ball
const TOP = 11 // no heap is taller
const MOST = 6 // balls lying about
const LIP = 2.5 // the box reaches this far past the pile at each end
const SECOND = 25 // steps

export const radius = (mass: number) => Math.sqrt(mass / Math.PI)

function goals(w: number): number[] {
  return Array.from({ length: w }, (_, i) => {
    const end = Math.min(1, (Math.min(i, w - 1 - i) + 1) / 9)
    const drift = 4.6 + 1.3 * Math.sin(i / 17 + 0.6) + 0.8 * Math.sin(i / 7.3) + 0.4 * Math.sin(i / 3.1 + 2)
    return drift * Math.sqrt(end)
  })
}

export function newPile(w: number): Pile {
  const goal = goals(w)
  return {
    h: goal.map(g => g * 0.45),
    goal,
    flakes: [],
    bits: [],
    gusts: [],
    balls: [],
    at: undefined,
    rest: 0,
    calm: SECOND * (60 + Math.random() * 60),
    storm: undefined,
  }
}

/** The same pile on a box of another width. */
export function refit(p: Pile, w: number): void {
  const old = p.h
  p.goal = goals(w)
  p.h = p.goal.map((g, i) => Math.min(g, old[Math.round((i * (old.length - 1)) / Math.max(1, w - 1))] ?? 0))
  p.flakes = []
  p.bits = []
  p.gusts = []
  p.at = undefined
  for (const b of p.balls) {
    b.x = (b.x * w) / Math.max(1, old.length)
    b.isHeld = false
  }
}

const isOverBox = (p: Pile, x: number) => x > -LIP && x < p.h.length - 1 + LIP
/** The snow's height under `x`, or nothing at all past the box's sides. */
const heightAt = (p: Pile, x: number) => (isOverBox(p, x) ? (p.h[Math.round(x)] ?? 0) : -Infinity)
const between = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
/** Where a ball of radius `r` lies at `x`: a little sunk in. */
const bedAt = (p: Pile, x: number, r: number) => heightAt(p, x) * 0.6 + r

/** The wind now: 0 when calm, up to 1 to the right or -1 to the left. */
export function wind(p: Pile): number {
  return p.storm === undefined ? 0 : p.storm.dir * Math.sin((Math.PI * p.storm.step) / p.storm.steps)
}

export function startStorm(p: Pile): void {
  p.storm = { step: 0, steps: Math.round(SECOND * (9 + Math.random() * 4)), dir: Math.random() < 0.5 ? 1 : -1 }
}

// Rolls the ball from one column to the next, taking snow along the way.
function roll(p: Pile, ball: Ball, from: number, to: number): void {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from)))
  for (let s = 1; s <= steps; s++) {
    const x = from + ((to - from) * s) / steps
    const reach = Math.max(1.5, radius(ball.mass) * 0.8)
    for (let i = Math.ceil(x - reach); i <= x + reach; i++) {
      const h = p.h[i]
      if (h === undefined || h < 0.7) continue
      const taken = (h - 0.5) * 0.4 * (1 - Math.abs(i - x) / (reach + 1))
      p.h[i] = h - taken
      ball.mass += taken * PACK
    }
  }
}

function puff(p: Pile, x: number, y: number, r: number, count: number): void {
  for (let i = 0; i < count; i++) {
    p.bits.push({ x: x + (Math.random() - 0.5) * r * 3, y: y + 1 + Math.random() * 2, vx: (Math.random() - 0.5) * 1.8, vy: 0.2 + Math.random() * 0.8 })
  }
}

// Too big to hold together: it falls apart into a heap.
function crumble(p: Pile, ball: Ball): void {
  const r = radius(ball.mass)
  const reach = Math.ceil(r * 2.6) + 2
  const share = (ball.mass / PACK / (reach + 1)) * 0.6
  for (let i = -reach; i <= reach; i++) {
    const c = Math.round(ball.x) + i
    const h = p.h[c]
    if (h !== undefined) p.h[c] = Math.min(TOP, h + (share * (1 + Math.cos((Math.PI * i) / (reach + 1))) * (TOP - h)) / (2 * TOP))
  }
  puff(p, ball.x, Math.max(0, heightAt(p, ball.x)), r, 16)
}

const held = (p: Pile) => p.balls.find(b => b.isHeld)

/** The pointer moved to `x`, `y` over the snow's room. */
export function point(p: Pile, x: number, y: number): void {
  const was = p.at
  p.at = { x, y }
  if (was === undefined || was.x === x || held(p) !== undefined) return

  // A ball under the pointer is picked up again.
  const near = p.balls.find(b => b.rest === 0 && !b.isMelting && isOverBox(p, b.x) && Math.hypot(b.x - x, b.y - y) < radius(b.mass) + 1.5)
  if (near !== undefined) {
    near.isHeld = true
    near.isDown = false
    return
  }

  const w = p.h.length
  if (p.rest > 0 || x < 1 || x > w - 2 || y < 0 || y > heightAt(p, x) + 3 || heightAt(p, x) < 0.8) return
  const lying = p.balls.filter(b => !b.isMelting)
  if (lying.length >= MOST) lying[0]!.isMelting = true
  p.balls.push({ x: between(was.x, 1, w - 2), y: 1, vx: 0, vy: 0, mass: 3, turn: 0, isHeld: true, isDown: false, isMelting: false, rest: 0 })
}

function release(p: Pile, ball: Ball, vx: number, vy: number, rest: number): void {
  ball.isHeld = false
  ball.isDown = false
  ball.vx = vx
  ball.vy = vy
  ball.rest = rest
  p.rest = Math.max(p.rest, 8)
}

/** The pointer went away: the ball drops where it is, and stays a ball. */
export function letGo(p: Pile): void {
  p.at = undefined
  const ball = held(p)
  if (ball !== undefined) release(p, ball, between(ball.vx * 0.5, -0.8, 0.8), 0, 6)
}

/** A press throws the ball the way it was going. */
export function toss(p: Pile): void {
  const ball = held(p)
  if (ball !== undefined) release(p, ball, between(ball.vx * 0.8, -1.8, 1.8), 1.15, 45)
}

/** Something is moving that wants every frame. */
export const isBusy = (p: Pile) =>
  p.storm !== undefined || p.bits.length > 0 || p.gusts.length > 0 || p.balls.some(b => b.isHeld || !b.isDown || Math.abs(b.vx) > 0.02)

function stepBall(p: Pile, ball: Ball, room: Room, blow: number): boolean {
  if (ball.rest > 0) ball.rest--
  if (ball.isMelting) {
    ball.mass -= 0.6
    if (ball.mass < 2) return false
  }
  const r = radius(ball.mass)

  if (ball.isHeld && p.at !== undefined) {
    const from = ball.x
    ball.x += (p.at.x - from) * 0.55
    ball.vx = ball.x - from
    ball.turn += ball.vx / Math.max(1.5, r)
    if (!isOverBox(p, ball.x)) {
      // Pushed past the side: down it goes.
      release(p, ball, between(ball.vx, -1.2, 1.2), 0, 0)
      return true
    }
    // Low, it rolls through the snow; lift the pointer and it comes along.
    if (p.at.y < heightAt(p, ball.x) + r * 2 + 2) roll(p, ball, from, ball.x)
    if (ball.mass >= TOO_BIG) {
      crumble(p, ball)
      p.rest = 20
      return false
    }
    ball.y += (Math.max(bedAt(p, ball.x, radius(ball.mass)), Math.min(room.up - r, p.at.y)) - ball.y) * 0.5
    return true
  }

  ball.vx += (blow * 0.1) / Math.max(2, r)
  ball.x += ball.vx
  ball.turn += ball.vx / Math.max(1.5, r)

  if (!isOverBox(p, ball.x)) {
    // Beside the box: clear its side, fall, and burst at the bottom.
    const side = ball.x < 0 ? -1 : 1
    const out = side < 0 ? -LIP - ball.x : ball.x - (p.h.length - 1 + LIP)
    if (out < r + 0.5) ball.x += side * 0.35
    ball.isDown = false
    ball.vy -= 0.055
    ball.y += ball.vy
    if (ball.y - r > -room.down) return true
    puff(p, ball.x, -room.down, r, 5)
    return false
  }

  const bed = bedAt(p, ball.x, r)
  if (ball.isDown) {
    ball.vx *= 0.93
    ball.y += (bed - ball.y) * 0.3
    return true
  }
  ball.vy -= 0.055
  ball.y += ball.vy
  if (ball.vy < 0 && ball.y <= bed) {
    if (ball.vy < -0.45) {
      puff(p, ball.x, heightAt(p, ball.x), r, 3)
      ball.vy *= -0.3
    } else {
      ball.vy = 0
      ball.isDown = true
    }
    ball.y = bed
  }
  return true
}

// Balls push each other along instead of passing through.
function bump(p: Pile): void {
  for (let i = 0; i < p.balls.length; i++) {
    for (let j = i + 1; j < p.balls.length; j++) {
      const a = p.balls[i]!
      const b = p.balls[j]!
      const gap = radius(a.mass) + radius(b.mass) - Math.hypot(a.x - b.x, a.y - b.y)
      if (gap <= 0) continue
      const side = a.x === b.x ? 1 : Math.sign(b.x - a.x)
      const push = Math.min(0.5, gap * 0.25)
      if (!a.isHeld) a.vx = between(a.vx - side * push * 0.5, -1.2, 1.2)
      if (!b.isHeld) b.vx = between(b.vx + side * push * 0.5, -1.2, 1.2)
    }
  }
}

function stepStorm(p: Pile, room: Room, blow: number): void {
  const w = p.h.length
  const force = Math.abs(blow)
  const dir = Math.sign(blow)

  // Driven snow, from the windward side and out of the air.
  for (let k = 0; k < 2; k++) {
    if (p.gusts.length < 60 && Math.random() < force) {
      const x = Math.random() < 0.4 ? (dir > 0 ? -20 : w + 20) : Math.random() * w
      p.gusts.push({ x, y: Math.random() * room.up, vx: dir * (1.4 + Math.random() * 1.4), vy: -0.05 - Math.random() * 0.2 })
    }
  }
  // The pile wears down: part drifts downwind, part flies off.
  for (let k = 0; k < w * 0.05 * force; k++) {
    const i = Math.floor(Math.random() * w)
    const h = p.h[i]!
    if (h < 0.8) continue
    const taken = (h - 0.4) * 0.16
    p.h[i] = h - taken
    const to = i + dir * (3 + Math.floor(Math.random() * 9))
    if (p.h[to] !== undefined) p.h[to] = Math.min(TOP, p.h[to]! + taken * 0.4)
    if (p.bits.length < 40 && Math.random() < 0.35) p.bits.push({ x: i, y: h + 1, vx: dir * (0.5 + Math.random()), vy: 0.2 + Math.random() * 0.6 })
  }
}

/** One step of 40 ms. `isLively` is false where less motion is asked for. */
export function step(p: Pile, room: Room, isLively: boolean): void {
  const w = p.h.length
  if (p.rest > 0) p.rest--

  if (!isLively) {
    p.storm = undefined
  } else if (p.storm === undefined) {
    if (--p.calm <= 0) startStorm(p)
  } else if (++p.storm.step >= p.storm.steps) {
    p.storm = undefined
    p.calm = SECOND * (180 + Math.random() * 180)
  }
  const blow = wind(p)

  if (blow !== 0) {
    stepStorm(p, room, blow)
  } else {
    // Snow keeps coming: the pile grows back slowly.
    for (let i = 0; i < w; i++) {
      const h = p.h[i]!
      p.h[i] = h + ((p.goal[i] ?? 0) - h) * (h < (p.goal[i] ?? 0) ? 0.0016 : 0.006)
    }
  }
  // Steep edges slide.
  for (let i = 0; i + 1 < w; i++) {
    const d = p.h[i]! - p.h[i + 1]!
    if (Math.abs(d) > 1.3) {
      const slide = (Math.abs(d) - 1.3) * 0.2 * Math.sign(d)
      p.h[i]! -= slide
      p.h[i + 1]! += slide
    }
  }

  if (!isLively) {
    p.flakes = []
  } else {
    if (p.flakes.length < Math.round(w / 34) && Math.random() < 0.05) {
      p.flakes.push({ x: 3 + Math.random() * (w - 6), y: Math.min(20, room.up), vx: (Math.random() - 0.5) * 0.08, vy: -0.13 - Math.random() * 0.07 })
    }
    p.flakes = p.flakes.filter(f => {
      f.x += f.vx + blow * 1.2
      f.y += f.vy
      if (!isOverBox(p, f.x)) return false
      const c = Math.round(f.x)
      if (f.y > heightAt(p, f.x)) return true
      for (const [i, k] of [[c - 1, 0.25], [c, 0.5], [c + 1, 0.25]] as const) {
        if (p.h[i] !== undefined && p.h[i]! < TOP) p.h[i]! += k
      }
      return false
    })
  }

  const isInRoom = (s: Speck) => s.x > -45 && s.x < w + 45 && s.y > Math.max(-room.down, heightAt(p, s.x))
  p.gusts = p.gusts.filter(g => {
    g.x += g.vx
    g.y += g.vy
    return isInRoom(g)
  })
  p.bits = p.bits.filter(b => {
    b.vx += blow * 0.05
    b.vy -= 0.07
    b.x += b.vx
    b.y += b.vy
    return isInRoom(b)
  })

  bump(p)
  p.balls = p.balls.filter(b => stepBall(p, b, room, blow))
}

export type Run = { x: number; y: number; w: number; h: number; color: string }

const SNOW = '#fbfdff'
const EDGE = '#b9cae0'
const SHADE = '#dbe6f2'
const LOOSE = '#c6d5e8'

// One layer of the pile, each run reaching down to the box so no seam shows.
function layer(h: readonly number[], less: number, color: string, out: Run[]): void {
  let level = 1
  for (;;) {
    let start = -1
    let isAny = false
    for (let i = 0; i <= h.length; i++) {
      const tall = i < h.length ? Math.round(h[i]!) : 0
      const isIn = Math.max(Math.min(1, tall), tall - less) >= level
      if (isIn && start < 0) start = i
      if (!isIn && start >= 0) {
        out.push({ x: start, y: level, w: i - start, h: level + 1, color })
        start = -1
        isAny = true
      }
    }
    if (!isAny) return
    level++
  }
}

function drawBall(ball: Ball, out: Run[]): void {
  const r = Math.max(1, radius(ball.mass))
  const n = Math.ceil(r)
  const cx = Math.round(ball.x)
  const cy = Math.round(ball.y)
  const disc = (rad: number, color: string) => {
    for (let y = -n; y <= n; y++) {
      const half = Math.round(Math.sqrt(Math.max(0, rad * rad - y * y)))
      if (Math.abs(y) <= rad && half > 0) out.push({ x: cx - half, y: cy + y + 1, w: half * 2, h: 1.1, color })
    }
  }
  disc(r, EDGE)
  disc(r - 0.9, SNOW)
  // Dents that go round with it, so it is seen to roll.
  if (r > 2.2) {
    for (let k = 0; k < 3; k++) {
      const a = -ball.turn + (k * Math.PI * 2) / 3
      out.push({ x: cx + Math.round(Math.cos(a) * r * 0.5) - 1, y: cy + Math.round(Math.sin(a) * r * 0.5) + 1, w: r > 4 ? 2 : 1, h: 1, color: SHADE })
    }
  }
}

/** The whole drawing as rectangles: `y` is the top, upward from the box's edge. */
export function draw(p: Pile): Run[] {
  const out: Run[] = []
  for (const f of p.flakes) out.push({ x: Math.round(f.x), y: Math.round(f.y), w: 1, h: 1, color: LOOSE })
  layer(p.h, 0, EDGE, out)
  layer(p.h, 1, SNOW, out)
  for (const b of p.balls) drawBall(b, out)
  for (const b of p.bits) out.push({ x: Math.round(b.x), y: Math.round(b.y) + 1, w: 1, h: 1, color: LOOSE })
  for (const g of p.gusts) out.push({ x: Math.round(g.x), y: Math.round(g.y), w: 2, h: 1, color: LOOSE })
  return out
}
