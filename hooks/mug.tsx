import type { ClientModule } from 'claude-code'

import { mug, PHASES } from './mug-art'

type Props = { used: number }
type State = { phase: number }

// The desktop's cell beside the prompt is about 8 by 16 screen pixels, so a
// quarter of its width and an eighth of its height is a 2 by 2 pixel.
const PX = 1 / 4
const PY = 1 / 8

const Mug: ClientModule<Props, State> = ({ used }, surface) => {
  const { Box } = surface.elements

  if (surface.state === undefined) {
    surface.setState({ phase: 0 })
    surface.every(2800 / PHASES, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) {
        surface.setState({ phase: ((surface.state?.phase ?? 0) + 1) % PHASES })
      }
    })
    surface.onPointer(e => {
      if (e.type === 'enter' || e.type === 'down') surface.post({ isOver: true })
      if (e.type === 'leave') surface.post({ isOver: false })
    })
  }

  const phase = surface.isMotionReduced ? 0 : (surface.state?.phase ?? 0)

  return (
    <Box width={4} height={2}>
      {mug(used, phase).map(r => (
        <Box
          position="absolute"
          left={r.x * PX}
          top={0.25 + r.y * PY}
          width={r.w * PX}
          height={r.h * PY}
          backgroundColor={r.color}
        />
      ))}
    </Box>
  )
}

export default Mug
