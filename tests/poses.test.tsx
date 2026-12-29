import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

const PANE = {
  plugin: 'melusine-sprites',
  component: 'Pane',
  requestId: 'melusine',
  surface: 'desktop',
  props: {
    title: 'Mélusine',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

async function captionAfter($: Parameters<TestBody>[0]): Promise<string | undefined> {
  const ui = await $.ui.mount(PANE)
  const text = (await ui.find({ type: 'Text' }))?.text
  await ui.unmount()
  return text
}

test('Bash fait courir Mélusine', async ($, on) => {
  on('tool.call', () => ({ result: {} }))
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(await captionAfter($)).toBe('Ça exécute, on court.')
})

test('Edit lui fait lancer une incantation', async ($, on) => {
  on('tool.call', () => ({ result: {} }))
  await $.tool.call({ tool: 'Edit', file_path: '/a', old_string: 'a', new_string: 'b' })
  expect(await captionAfter($)).toBe('Je réécris le réel.')
})

test('Read la fait fouiller', async ($, on) => {
  on('tool.call', () => ({ result: {} }))
  await $.tool.call({ tool: 'Read', file_path: '/a' })
  expect(await captionAfter($)).toBe('Je fouille…')
})

test('après une lecture, la marche alterne walk-a et walk-b jusqu\'à la pose suivante', async ($, on) => {
  const clock = mock.clock(on)
  on('fs.read', (_, e) => ({ value: { base64: e.path.split('/').pop()! } }))
  const blits: string[] = []
  on('ui.blit', (_, e) => {
    if ('source' in e && 'png' in e.source) blits.push(e.source.png)
    return { value: {} }
  })
  on('tool.call', () => ({ result: {} }))

  await $.tool.call({ tool: 'Read', file_path: '/a' })
  await clock.advance(250)
  await clock.advance(250)
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await clock.advance(1000)

  expect(blits).toEqual(['walk-b.png', 'walk-a.png'])
})
