import type { Beneath, ClientModule } from 'claude-code'

import { draw, isBusy, letGo, newPile, point, refit, step, toss } from './snow-pile'
import type { Pile, Room } from './snow-pile'

// The desktop's snow on the message box. It floats over the foot of the
// conversation and beside the box, takes no room, and passes presses on wherever it is blank.

/** `ledge` is the row the box's top edge is on; `width` and `right` place the box where the app does not say. */
type Props = { ledge: number; width: number; right: number }
type State = { pile: Pile | undefined; tick: number }
type Ledge = { left: number; top: number; columns: number }

// A cell here is about 8 by 16 screen pixels, so this is a 3 by 3 pixel.
const PX = 3 / 8
const PY = 3 / 16
const INSET = 1 // columns kept clear at each rounded corner

// The top edge of the message box: the widest thing whose top is about where
// the region was hung.
function ledge(beneath: readonly Beneath[] | undefined, columns: number, props: Props): Ledge {
  let best: Beneath | undefined
  for (const b of beneath ?? []) {
    if (b.kind === 'interface' && Math.abs(b.y - props.ledge) < 1.5 && b.columns >= 16 && b.columns > (best?.columns ?? 0)) best = b
  }
  return best === undefined
    ? { left: Math.max(0, columns - props.right - props.width), top: props.ledge, columns: Math.min(props.width, columns) }
    : { left: best.x, top: best.y, columns: best.columns }
}

const SnowDrift: ClientModule<Props, State> = (props, surface) => {
  const { Box } = surface.elements
  const { columns, rows } = surface
  const find = () => ledge(surface.beneath, surface.columns, props)

  if (surface.state === undefined) {
    surface.setState({ pile: undefined, tick: 0 })
    surface.every(40, () => {
      const s = surface.state
      if (s?.pile === undefined || !surface.isWindowFocused) return
      const isMoving = isBusy(s.pile)
      const { top } = find()
      const room: Room = { up: Math.floor(top / PY) - 1, down: Math.floor((surface.rows - top) / PY) }
      step(s.pile, room, !surface.isMotionReduced)
      // Resting snow is drawn about eight times a second, a rolling ball each step.
      if (isMoving || isBusy(s.pile) || s.tick % 3 === 0) surface.setState({ pile: s.pile, tick: s.tick + 1 })
      else s.tick++
    })
    surface.onPointer(e => {
      const pile = surface.state?.pile
      if (pile === undefined) return
      if (e.type === 'leave') return letGo(pile)
      if (e.type === 'down') return toss(pile)
      if (e.type !== 'move') return
      const at = find()
      const x = ((e.fine?.x ?? e.x + 0.5) - at.left - INSET) / PX
      const y = (at.top - (e.fine?.y ?? e.y + 0.5)) / PY
      point(pile, x, y)
    })
  }

  const at = find()
  const w = Math.floor((at.columns - 2 * INSET) / PX)
  if (columns === 0 || w < 24) return <Box />

  // The pile is made once the box's width is known, and follows it after.
  const state = surface.state
  if (state !== undefined) {
    if (state.pile === undefined) state.pile = newPile(w)
    else if (state.pile.h.length !== w) refit(state.pile, w)
  }

  return (
    <Box width={columns} height={rows}>
      {(state?.pile === undefined ? [] : draw(state.pile)).map(r => (
        <Box
          position="absolute"
          left={at.left + INSET + r.x * PX}
          top={at.top - r.y * PY}
          width={r.w * PX}
          height={r.h * PY}
          backgroundColor={r.color}
        />
      ))}
    </Box>
  )
}

export default SnowDrift
