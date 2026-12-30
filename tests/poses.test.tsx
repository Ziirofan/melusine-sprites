import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { miniFor, shouldChime } from '../hooks/register'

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

test('après une lecture, la marche boucle de walk-1 à walk-6 jusqu\'à la pose suivante', async ($, on) => {
  const clock = mock.clock(on)
  on('fs.read', (_, e) => ({ value: { base64: e.path.split('/').pop()! } }))
  const blits: string[] = []
  on('ui.blit', (_, e) => {
    if ('source' in e && 'png' in e.source) blits.push(e.source.png)
    return { value: {} }
  })
  on('tool.call', () => ({ result: {} }))

  await $.tool.call({ tool: 'Read', file_path: '/a' })
  for (let i = 0; i < 7; i++) await clock.advance(150)
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await clock.advance(1000)

  expect(blits).toEqual(['walk-2.png', 'walk-3.png', 'walk-4.png', 'walk-5.png', 'walk-6.png', 'walk-1.png', 'walk-2.png'])
})

const MUTE_COMMAND = {
  command: 'melusine-mute',
  args: '',
  origin: { kind: 'composer' },
  presentation: { isFullscreen: true, columns: 120 },
} as const

test('/melusine-mute bascule le son', async ($, on) => {
  mock.store(on)
  expect((await $.command.run(MUTE_COMMAND)).text).toBe('Mélusine se tait.')
  expect((await $.command.run(MUTE_COMMAND)).text).toBe('Mélusine retrouve sa voix.')
})

test('le carillon ne sonne que pour un tour long et sans sourdine', () => {
  expect(shouldChime(0, 25_000, false)).toBe(true)
  expect(shouldChime(0, 5_000, false)).toBe(false)
  expect(shouldChime(0, 25_000, true)).toBe(false)
  expect(shouldChime(undefined, 25_000, false)).toBe(false)
})

const MINI_COMMAND = { ...MUTE_COMMAND, command: 'melusine-mini' } as const

const BESIDE_PROMPT = {
  plugin: 'melusine-sprites',
  component: 'BesidePrompt',
  surface: 'terminal',
  props: { maxColumns: 40, floatRows: 20, floatColumns: 80, isWorking: false, view: {} },
} as const

async function miniCharacterCount($: Parameters<TestBody>[0]): Promise<number> {
  const ui = await $.ui.mount(BESIDE_PROMPT)
  const texts = await ui.findAll({ type: 'Text' })
  await ui.unmount()
  return texts.map(t => t.text ?? '').join('').replace(/\s/g, '').length
}

test('la mini-Mélusine est éteinte par défaut et /melusine-mini l\'allume', async ($, on) => {
  mock.store(on)
  expect(await miniCharacterCount($)).toBe(0)
  expect((await $.command.run(MINI_COMMAND)).text).toBe('Mini-Mélusine affichée.')
  expect(await miniCharacterCount($)).toBeGreaterThan(40)
  expect((await $.command.run(MINI_COMMAND)).text).toBe('Mini-Mélusine rangée.')
  expect(await miniCharacterCount($)).toBe(0)
})

test('la mini ne s\'affiche que si ses 8 lignes tiennent sous floatRows', () => {
  expect(miniFor(20)?.length).toBe(8)
  expect(miniFor(8)?.length).toBe(8)
  expect(miniFor(7)).toBeUndefined()
})
