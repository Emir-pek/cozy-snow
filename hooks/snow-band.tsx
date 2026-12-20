import type { ClientModule } from 'claude-code'

// The terminal's snow band: a few rows above the prompt where flakes drift
// down slowly. Runs on the terminal's own frame clock, so it costs the
// session nothing; it rests while the window is unfocused or motion is reduced.

type Flake = { x: number; y: number; v: number; d: number; c: number }
type State = { flakes: Flake[]; cols: number; rows: number }
type Props = { rows: number }

// Far, middle and near flakes: same pace of fall per layer, never growing.
const GLYPHS = ['·', '*', '❄'] as const
const COLORS = ['#7f93ad', '#c9d8ec', '#f4f8ff'] as const

function spawn(cols: number, rows: number, fromTop: boolean): Flake {
  const r = Math.random()
  const c = r < 0.45 ? 0 : r < 0.8 ? 1 : 2
  return {
    x: Math.random() * cols,
    y: fromTop ? -Math.random() * 1.5 : Math.random() * rows,
    v: 0.06 + c * 0.03 + Math.random() * 0.02,
    d: (Math.random() - 0.5) * 0.08,
    c,
  }
}

const countFor = (cols: number) => Math.max(4, Math.round(cols / 3))

function fit(flakes: Flake[], cols: number, rows: number): Flake[] {
  const want = countFor(cols)
  const kept = flakes.slice(0, want).map(f => (f.x >= cols ? { ...f, x: f.x % cols } : f))
  while (kept.length < want) {
    kept.push(spawn(cols, rows, false))
  }
  return kept
}

function step(s: State, cols: number, rows: number): State {
  const moved = s.flakes.map(f => {
    const y = f.y + f.v
    if (y >= rows) {
      return spawn(cols, rows, true)
    }
    let x = f.x + f.d
    if (x < 0) x += cols
    if (x >= cols) x -= cols
    return { ...f, x, y }
  })
  return { flakes: cols === s.cols ? moved : fit(moved, cols, rows), cols, rows }
}

const SnowBand: ClientModule<Props, State> = (props, surface) => {
  const { Box, Text } = surface.elements
  const rows = Math.max(1, props.rows)
  const cols = Math.max(1, surface.columns || 80)

  let state = surface.state
  if (state === undefined) {
    state = { flakes: fit([], cols, rows), cols, rows }
    surface.setState(state)
    // Older builds report neither flag: missing means keep snowing.
    const flags = surface as { isMotionReduced?: boolean; isWindowFocused?: boolean }
    surface.every(140, () => {
      const s = surface.state
      if (s === undefined || flags.isMotionReduced === true || flags.isWindowFocused === false) {
        return
      }
      surface.setState(step(s, Math.max(1, surface.columns || s.cols), rows))
    })
  }

  // Lay the flakes on a grid; the nearest flake wins a shared cell.
  const grid: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(-1))
  for (const f of state.flakes) {
    const y = Math.floor(f.y)
    const x = Math.floor(f.x)
    const line = grid[y]
    if (line !== undefined && x >= 0 && x < cols && (line[x] ?? -1) < f.c) {
      line[x] = f.c
    }
  }

  return (
    <Box flexDirection="column">
      {grid.map(line => {
        const parts: (string | ReturnType<typeof Text>)[] = []
        let gap = ''
        for (const c of line) {
          if (c < 0) {
            gap += ' '
          } else {
            if (gap !== '') {
              parts.push(gap)
              gap = ''
            }
            parts.push(<Text color={COLORS[c as 0 | 1 | 2]}>{GLYPHS[c as 0 | 1 | 2]}</Text>)
          }
        }
        if (gap !== '') parts.push(gap)
        return <Text wrap="truncate-end">{parts}</Text>
      })}
    </Box>
  )
}

export default SnowBand
