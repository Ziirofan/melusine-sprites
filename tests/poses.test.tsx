import { expect, test } from 'claude-code/testing'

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

async function captionAfter(
  $: Parameters<Parameters<typeof test>[1]>[0],
): Promise<string | undefined> {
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
