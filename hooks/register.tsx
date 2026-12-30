import { atom, read, update } from 'claude-code'
import type { EngineInterface as Engine, Register } from 'claude-code'

import type { Pose } from '../types'
import { MINI, type Mini, type MiniCell } from './mini'

const PANE = 'melusine'
const TITLE = 'Mélusine'
const SPRITE_COLUMNS = 22
const SPRITE_ROWS = 16
const SPRITE_KEY = 'sprite'
const PANE_COLUMNS = 26
const CELEBRATE_MS = 4000
const SLEEP_AFTER_MS = 120_000
const WALK_FRAME_MS = 150
const WALK_CYCLE = ['walk-1', 'walk-2', 'walk-3', 'walk-4', 'walk-5', 'walk-6'] as const satisfies readonly Pose[]
const CHIME_ASSET = 'assets/spell.wav'
const CHIME_MIN_TURN_MS = 20_000
const MUTED_KEY = 'muted'
const MINI_KEY = 'mini'

const CAPTIONS: Record<Pose, string> = {
  idle: 'Prête. Évidemment.',
  'walk-1': 'Je fouille…',
  'walk-2': 'Je fouille…',
  'walk-3': 'Je fouille…',
  'walk-4': 'Je fouille…',
  'walk-5': 'Je fouille…',
  'walk-6': 'Je fouille…',
  run: 'Ça exécute, on court.',
  back: 'Je réfléchis. Ne me presse pas.',
  guard: "J'envoie un éclaireur.",
  cast: 'Je réécris le réel.',
  spell: 'Fait. Tu peux applaudir.',
  hurt: 'Aïe. On en reparle.',
  sleep: 'Zzz… réveille-moi.',
}

const READ_TOOLS = new Set(['Read', 'Grep', 'Glob', 'WebFetch', 'WebSearch', 'LS'])
const WRITE_TOOLS = new Set(['Edit', 'Write', 'NotebookEdit', 'MultiEdit'])
const SCOUT_TOOLS = new Set(['Agent', 'Task'])

const pose = atom({ plugin: 'melusine-sprites', key: 'pose' } as const, 'idle' as Pose, {
  shape: 'pose-1',
})

const isMiniShown = atom({ plugin: 'melusine-sprites', key: 'isMiniShown' } as const, false)

const sprites = new Map<Pose, string>()
let pendingTimer: { cancel: () => void } | undefined
let walkTicker: { cancel: () => void } | undefined
let walkStep = 0
let turnStartedAt: number | undefined

export function shouldChime(startedAt: number | undefined, now: number, muted: boolean): boolean {
  return !muted && startedAt !== undefined && now - startedAt >= CHIME_MIN_TURN_MS
}

async function chimeIfEarned($: Engine) {
  const muted = (await $.store.get(MUTED_KEY)) === true
  if (!shouldChime(turnStartedAt, await $.clock.now(), muted)) return
  await $.audio.play({ asset: CHIME_ASSET }).catch(() => {})
}

export function miniFor(floatRows: number): Mini | undefined {
  return MINI.length <= floatRows ? MINI : undefined
}

function miniGlyph([top, bottom]: MiniCell): { char: string; color?: string; backgroundColor?: string } {
  if (top && bottom) return { char: '▀', color: top, backgroundColor: bottom }
  if (top) return { char: '▀', color: top }
  if (bottom) return { char: '▄', color: bottom }
  return { char: ' ' }
}

function poseForTool(tool: string): Pose {
  if (READ_TOOLS.has(tool)) return WALK_CYCLE[0]
  if (tool === 'Bash') return 'run'
  if (WRITE_TOOLS.has(tool)) return 'cast'
  if (SCOUT_TOOLS.has(tool)) return 'guard'
  return 'back'
}

async function spriteFor($: Engine, p: Pose): Promise<string> {
  const cached = sprites.get(p)
  if (cached) return cached
  const { base64 } = await $.fs.read(`${$.plugin.root}/assets/${p}.png`, { as: 'bytes' })
  sprites.set(p, base64)
  return base64
}

// Swapping the keyed Image by blit avoids a full redraw on every frame.
function startWalking($: Engine) {
  if (walkTicker) return
  walkStep = 0
  walkTicker = $.clock.every(WALK_FRAME_MS, () => {
    walkStep = (walkStep + 1) % WALK_CYCLE.length
    void spriteFor($, WALK_CYCLE[walkStep]!).then(png => {
      if (walkTicker) return $.ui.blit({ requestId: PANE, key: SPRITE_KEY, source: { png } })
    })
  })
}

function stopWalking() {
  walkTicker?.cancel()
  walkTicker = undefined
}

async function setPose($: Engine, next: Pose) {
  pendingTimer?.cancel()
  pendingTimer = undefined
  if (next === WALK_CYCLE[0]) startWalking($)
  else stopWalking()
  await update($, pose, () => next)
}

function scheduleRest($: Engine, afterMs: number, then: Pose) {
  pendingTimer?.cancel()
  pendingTimer = $.clock.after(afterMs, () => {
    void update($, pose, () => then)
    pendingTimer =
      then === 'sleep'
        ? undefined
        : $.clock.after(SLEEP_AFTER_MS, () => void update($, pose, () => 'sleep'))
  })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'melusine',
      description: 'Rouvre le panneau de Mélusine',
    })
    await $.command.register({
      name: 'melusine-mute',
      description: 'Coupe ou rend le carillon de fin de tâche',
    })
    await $.command.register({
      name: 'melusine-mini',
      description: 'Affiche ou range la mini-Mélusine au-dessus du prompt',
    })
    await $.command.register({
      name: 'melusine-diag',
      description: "Dit pourquoi l'image de Mélusine ne s'affiche pas",
    })
    void $.ui.open({ id: PANE, title: TITLE, columns: PANE_COLUMNS })
    await update($, isMiniShown, () => false)
    if ((await $.store.get(MINI_KEY)) === true) await update($, isMiniShown, () => true)
    await setPose($, 'idle')
    scheduleRest($, SLEEP_AFTER_MS, 'sleep')
    return next(e)
  })

  on('command.run', { command: 'melusine' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE, columns: PANE_COLUMNS })
    return { text: 'Mélusine est de retour dans son panneau.' }
  })

  on('command.run', { command: 'melusine-mute' }, async $ => {
    const muted = (await $.store.get(MUTED_KEY)) !== true
    await $.store.set(MUTED_KEY, muted)
    return { text: muted ? 'Mélusine se tait.' : 'Mélusine retrouve sa voix.' }
  })

  on('command.run', { command: 'melusine-mini' }, async $ => {
    const shown = (await $.store.get(MINI_KEY)) !== true
    await $.store.set(MINI_KEY, shown)
    await update($, isMiniShown, () => shown)
    return { text: shown ? 'Mini-Mélusine affichée.' : 'Mini-Mélusine rangée.' }
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const mini = miniFor(e.props.floatRows)
    if (!mini || !(await read($, isMiniShown))) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box width={0} height={1}>
        <Box position="absolute" anchor="above" right={1} flexDirection="column">
          {mini.map((row, y) => (
            <Text key={`r${y}`}>
              {row.map((cell, x) => {
                const { char, ...colors } = miniGlyph(cell)
                return <Text key={`c${x}`} {...colors}>{char}</Text>
              })}
            </Text>
          ))}
        </Box>
      </Box>
    )
  })

  on('command.run', { command: 'melusine-diag' }, async $ => {
    const current = await read($, pose)
    const png = sprites.get(current)
    if (!png) return { text: `diag: aucun sprite en cache pour ${current} (panneau jamais dessiné en terminal ?)` }
    const result = await $.ui.blit({ requestId: PANE, key: SPRITE_KEY, source: { png } })
    return { text: `diag: ${JSON.stringify(result)}` }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      turnStartedAt = await $.clock.now()
      await setPose($, 'back')
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    await setPose($, poseForTool(e.tool))
    const ran = await next(e)
    if (ran.isError === true) await setPose($, 'hurt')
    return ran
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId !== undefined) return done
    const isSuccess = e.reason === 'answer'
    await setPose($, isSuccess ? 'spell' : 'hurt')
    if (isSuccess) void chimeIfEarned($)
    scheduleRest($, CELEBRATE_MS, 'idle')
    return done
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const current = await read($, pose)
    const caption = CAPTIONS[current]

    if (e.surface !== 'terminal') {
      const { Box, Text } = $.ui.resolve(e)
      return (
        <Box flexDirection="column">
          <Text italic>{caption}</Text>
        </Box>
      )
    }

    const { Box, Text, Image } = $.ui.resolve(e)
    const png = await spriteFor($, current)

    return (
      <Box flexDirection="column" alignItems="center">
        <Image
          key={SPRITE_KEY}
          source={{ png }}
          columns={SPRITE_COLUMNS}
          rows={SPRITE_ROWS}
          alt={`Mélusine (${current})`}
        />
        <Text italic>{caption}</Text>
      </Box>
    )
  })
}
