import { expect, test } from 'claude-code/testing'

test('the desktop scene has the visitors and fits the size limit', async $ => {
  const ui = await $.ui.mount({ plugin: 'cozy-snow', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { scene: 'snowy-cabin', plugin: 'cozy-snow' } } as never)
  const svg = await ui.find({ type: 'Svg' })
  const source = String((svg as { props?: { source?: string } } | undefined)?.props?.source)
  expect(source.includes('class="walk"') && source.includes('class="fly"')).toBe(true)
  expect(source.length < 60000).toBe(true)
  await ui.unmount()
})

test('the engine takes the whole theme, sound included', async ($, on) => {
  const sets: unknown[] = []
  on('theme.set', (_, e) => {
    sets.push(e)
    return { value: { isDrawn: true, requestId: 'theme' } } as never
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(sets.length).toBe(1)
  expect(JSON.stringify(sets[0]).includes('"scatter":0.02')).toBe(true)
})
