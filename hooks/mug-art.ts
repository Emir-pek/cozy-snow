export type Rect = { x: number; y: number; w: number; h: number; color: string }

export const GRID = { width: 13, height: 13 } as const

const WALL = '#d97757'
const CREAM = '#fff6ea'
// Theme keys, so these follow the app's light and dark look by themselves.
const INSIDE = 'userMessageBackground'
const INK = 'text'
// A gray that reads on both looks; the two digits after it are its opacity.
const STEAM = '#a6afbd'
const FADE = ['ff', 'b3', '4d', 'b3'] as const

/** Steam phases in one slow blink; phase 0 is the still picture. */
export const PHASES = FADE.length

const rect = (x: number, y: number, w: number, h: number, color: string): Rect => ({ x, y, w, h, color })

/** Cocoa rows in the cup, 0 to 7. */
export function levelOf(used: number): number {
  return used >= 100 ? 0 : Math.max(1, Math.round((1 - used / 100) * 7))
}

/** The mug as rectangles on a 13 by 13 pixel grid, painted in order. */
export function mug(used: number, phase = 0): Rect[] {
  const level = levelOf(used)
  const top = 12 - level
  const isHappy = used < 40
  const isLow = used >= 85
  const steam = STEAM + FADE[phase % PHASES]
  const eyes = top <= (isHappy || isLow ? 8 : 9) ? CREAM : INK

  const art = [
    rect(0, 4, 1, 9, WALL),
    rect(8, 4, 1, 9, WALL),
    rect(1, 12, 7, 1, WALL),
    rect(9, 6, 2, 1, WALL),
    rect(11, 7, 1, 2, WALL),
    rect(9, 9, 2, 1, WALL),
    rect(1, 4, 7, 8, INSIDE),
  ]
  if (level > 0) {
    art.push(rect(1, top, 7, level, isLow ? '#b23a48' : '#6b3f2a'))
    art.push(rect(1, top, 7, 1, isLow ? '#d0606c' : '#94603f'))
  }
  if (!isLow) {
    art.push(rect(2, 1, 1, 2, steam), rect(3, 0, 1, 1, steam))
  }
  if (isHappy) {
    art.push(rect(5, 2, 1, 1, steam), rect(6, 0, 1, 2, steam))
    if (level > 5) {
      art.push(rect(2, top - 1, 2, 1, CREAM), rect(5, top - 1, 1, 1, CREAM))
    }
    art.push(rect(2, 8, 1, 2, eyes), rect(6, 8, 1, 2, eyes), rect(4, 10, 1, 1, eyes))
  } else if (used >= 100) {
    art.push(rect(2, 9, 2, 1, INK), rect(5, 9, 2, 1, INK))
  } else {
    art.push(rect(2, 9, 1, 1, eyes), rect(6, 9, 1, 1, eyes))
  }
  return art
}
