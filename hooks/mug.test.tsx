import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { ending, languageOf, leftText, limitOf, resetText } from './limit'
import { levelOf, mug } from './mug-art'

const NOW = Date.parse('2026-12-22T12:00:00Z')
const RESET = '2026-12-22T14:10:00Z'
const five = (percentUsed: number, resetsAt = RESET) => [{ kind: 'five_hour', percentUsed, resetsAt }]

const MODE = { plugin: 'cozy-snow', component: 'SessionMode', requestId: 'session-mode', props: { modes: [] } } as const
const BESIDE = {
  plugin: 'cozy-snow',
  component: 'BesidePrompt',
  requestId: 'site:beside-prompt',
  surface: 'desktop',
  props: { maxColumns: 12, floatRows: 14, floatColumns: 90, isWorking: false, view: {} },
} as const

function engine(on: On, rateLimits: ReturnType<typeof five>) {
  mock.clock(on, { now: NOW })
  on('session.usage', () => ({ value: { startedAt: NOW, context: {}, rateLimits } }) as never)
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>{`engine ${'modes' in e.props ? (e.props.modes as string[]).join(',') : ''}`}</Text>
  })
}

test('Turkish endings', () => {
  const said = [65, 40, 6, 100, 90, 72, 33, 9, 10, 20, 50, 60, 70, 80, 1, 4].map(n => `${n}'${ending(n)}`)
  expect(said.join(' ')).toBe("65'i 40'ı 6'sı 100'ü 90'ı 72'si 33'ü 9'u 10'u 20'si 50'si 60'ı 70'i 80'i 1'i 4'ü")
})

test('texts, reset time and edges, in both languages', () => {
  const l = limitOf(five(35), NOW)!
  expect(leftText(l, 'tr')).toBe("Limitin %65'i duruyor")
  expect(resetText(l, NOW, 'tr')).toBe('2 sa 10 dk sonra yeniden dolar')
  expect(leftText(l, 'en')).toBe('65% of your limit left')
  expect(resetText(l, NOW, 'en')).toBe('Refills in 2 h 10 min')
  expect(limitOf(five(99.8), NOW)!.left).toBe(1)
  const over = limitOf(five(100), NOW)!
  expect([leftText(over, 'tr'), leftText(over, 'en')].join()).toBe('Limitin bitti,Your limit is used up')
  const full = limitOf(five(90, '2026-12-22T11:00:00Z'), NOW)!
  expect([leftText(full, 'tr'), leftText(full, 'en')].join()).toBe('Limitin yenilendi,Your limit is full again')
  expect(limitOf([], NOW)).toBe(undefined)
})

test('the language: picked, then Claude\'s, then the place', () => {
  expect(languageOf('English', 'turkish', 'Europe/Istanbul')).toBe('en')
  expect(languageOf('Türkçe', 'english', 'Europe/Paris')).toBe('tr')
  for (const set of ['turkish', 'Türkçe', 'tr']) expect(languageOf('auto', set, 'Europe/Paris')).toBe('tr')
  expect(languageOf('auto', 'japanese', 'Europe/Istanbul')).toBe('en')
  for (const unset of [undefined, '', 'Default (English)']) {
    expect(languageOf('auto', unset, 'Europe/Istanbul')).toBe('tr')
    expect(languageOf('auto', unset, 'America/New_York')).toBe('en')
  }
})

test('cocoa level and bounds of the art', () => {
  expect([0, 35, 60, 90, 99.9, 100].map(levelOf).join()).toBe('7,5,3,1,1,0')
  for (let used = 0; used <= 100; used++) {
    for (const r of mug(used)) {
      expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= 13 && r.y + r.h <= 13).toBe(true)
    }
  }
})

test('the chip beside the model, and its press', { options: { language: 'Türkçe' } }, async ($, on) => {
  engine(on, five(35))
  let said = ''
  on('ui.toast', (_, e) => {
    said = (e as unknown as { text: string }).text
    return { value: undefined } as never
  })
  const ui = await $.ui.mount({ ...MODE, surface: 'desktop' })
  const chip = await ui.find({ key: 'cocoa' })
  expect(chip?.text).toContain('▰▰▰▱▱')
  await ui.press({ key: 'cocoa' })
  expect(said).toBe("Limitin %65'i duruyor · 2 sa 10 dk sonra yeniden dolar")
  await ui.unmount()
})

test('the terminal keeps its own modes', { options: { language: 'Türkçe' } }, async ($, on) => {
  engine(on, five(35))
  const ui = await $.ui.mount({ ...MODE, props: { modes: ['focus'] }, surface: 'terminal' })
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine focus,☕ %65 kaldı')
  await ui.unmount()
})

test('nothing is drawn without limit data, or without room', async ($, on) => {
  engine(on, [])
  const chip = await $.ui.mount({ ...MODE, surface: 'desktop' })
  expect(await chip.find({ key: 'cocoa' })).toBe(undefined)
  await chip.unmount()
  const beside = await $.ui.mount({ ...BESIDE, props: { ...BESIDE.props, maxColumns: 2 } })
  expect(await beside.find({ key: 'mug' })).toBe(undefined)
  await beside.unmount()
})

for (const used of [5, 60, 90, 100]) {
  test(`the pixel mug at ${used}% used, and its bubble under the pointer`, { options: { language: 'Türkçe' } }, async ($, on) => {
    engine(on, five(used))
    const ui = await $.ui.mount(BESIDE)
    expect(await ui.find({ key: 'mug' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Limitin/ })).toBe(undefined)
    await ui.pointer({ type: 'enter', x: 1, y: 1, in: 'mug' })
    expect(await ui.find({ type: 'Text', text: /Limitin/ })).toBeDefined()
    expect((await ui.find({ type: 'Text', text: /yeniden/ }))?.text).toBe('2 sa 10 dk sonra yeniden dolar')
    await ui.pointer({ type: 'leave', x: 1, y: 1, in: 'mug' })
    expect(await ui.find({ type: 'Text', text: /Limitin/ })).toBe(undefined)
    await ui.unmount()
  })
}

test('the English mug', { options: { language: 'English' } }, async ($, on) => {
  engine(on, five(35))
  const ui = await $.ui.mount(BESIDE)
  await ui.pointer({ type: 'enter', x: 1, y: 1, in: 'mug' })
  expect((await ui.find({ type: 'Text', text: /limit/ }))?.text).toBe('65% of your limit left')
  expect((await ui.find({ type: 'Text', text: /Refills/ }))?.text).toBe('Refills in 2 h 10 min')
  await ui.unmount()
  const terminal = await $.ui.mount({ ...MODE, surface: 'terminal' })
  expect((await terminal.find({ type: 'Text' }))?.text).toBe('engine ☕ 65% left')
  await terminal.unmount()
})
