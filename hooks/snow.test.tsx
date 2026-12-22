import { expect, test } from 'claude-code/testing'

import { draw, letGo, newPile, point, startStorm, step, wind } from './snow-pile'
import type { Pile } from './snow-pile'

const ROOM = { up: 30, down: 32 }
const W = 250

function settled(): Pile {
  const p = newPile(W)
  p.calm = Infinity
  run(p, 2000)
  return p
}
function run(p: Pile, steps: number): void {
  for (let i = 0; i < steps; i++) step(p, ROOM, true)
}
function sweep(p: Pile, from: number, to: number, y = 3): void {
  const by = Math.sign(to - from) * 1.5
  for (let x = from; by > 0 ? x < to : x > to; x += by) {
    point(p, x, y)
    step(p, ROOM, true)
  }
}
const tallest = (p: Pile) => Math.max(...p.h)

test('a ball let go stays a ball, and makes no heap', () => {
  const p = settled()
  sweep(p, 60, 110)
  expect(p.balls.length).toBe(1)
  letGo(p)
  run(p, 3000)
  expect(p.balls.length).toBe(1)
  expect(p.balls[0]!.isDown).toBe(true)
  expect(tallest(p) < 9).toBe(true)
})

test('only a ball grown too big falls apart into a heap', () => {
  const p = settled()
  let biggest = 0
  let passes = 0
  let peak = 0
  for (let to = 230, x = 20; peak === 0 && passes < 12; passes++, to = to === 230 ? 20 : 230) {
    for (; peak === 0 && Math.abs(to - x) > 1; x += Math.sign(to - x) * 1.5) {
      point(p, x, 3)
      step(p, ROOM, true)
      const ball = p.balls.find(b => b.isHeld)
      if (ball !== undefined) biggest = Math.max(biggest, ball.mass)
      else if (biggest > 100) peak = tallest(p)
    }
    run(p, 200)
  }
  expect(biggest > 280).toBe(true)
  expect(passes > 1).toBe(true)
  expect(peak > 9).toBe(true)
})

test('a ball pushed past either side falls away', () => {
  for (const to of [-12, W + 12]) {
    const p = settled()
    const start = to < 0 ? 40 : W - 40
    sweep(p, start, to)
    expect(p.balls.some(b => b.isHeld)).toBe(false)
    p.at = undefined
    run(p, 120)
    expect(p.balls.length).toBe(0)
  }
})

test('a storm wears the pile down, and it grows back', () => {
  const p = settled()
  const sum = () => p.h.reduce((a, b) => a + b, 0)
  const before = sum()
  startStorm(p)
  while (wind(p) !== 0 || p.storm !== undefined) {
    step(p, ROOM, true)
    if (p.storm === undefined) p.calm = Infinity
  }
  expect(sum() < before * 0.6).toBe(true)
  expect(p.h.every(h => h >= 0 && h < 12)).toBe(true)
  run(p, 2500)
  expect(sum() > before * 0.85).toBe(true)
  expect(draw(p).length < 200).toBe(true)
})

test('less motion: no flakes and no storm', () => {
  const p = newPile(W)
  p.calm = 1
  for (let i = 0; i < 200; i++) step(p, ROOM, false)
  expect(p.storm).toBe(undefined)
  expect(p.flakes.length).toBe(0)
})

test('the desktop draws the snow with no limit data and no gutter, and takes the pointer', async ($, on) => {
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [] } }) as never)
  for (const maxColumns of [20, 0]) {
    const props = { maxColumns, floatRows: 30, floatColumns: 140, isWorking: false, view: {} }
    const ui = await $.ui.mount({ plugin: 'cozy-snow', component: 'BesidePrompt', requestId: 'beside', surface: 'desktop', props: props as never })
    expect(await ui.find({ key: 'drift' })).toBeDefined()
    await ui.resize({ columns: 160, rows: 12, in: 'drift' })
    for (let x = 60; x < 90; x += 0.5) {
      await ui.pointer({ type: 'move', x: Math.floor(x), y: 5, fine: { x, y: 5.6 }, in: 'drift' })
    }
    await ui.pointer({ type: 'down', x: 90, y: 5, button: 'left', in: 'drift' })
    await ui.pointer({ type: 'leave', x: 90, y: 5, in: 'drift' })
    expect(await ui.find({ key: 'drift' })).toBeDefined()
    await ui.unmount()
  }
})
