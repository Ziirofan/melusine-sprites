export type Pose =
  | 'idle'
  | 'walk-a'
  | 'walk-b'
  | 'run'
  | 'back'
  | 'guard'
  | 'cast'
  | 'spell'
  | 'hurt'
  | 'sleep'

declare module 'claude-code' {
  interface PluginState {
    'melusine-sprites': { pose: Shaped<Pose>; isMiniShown: boolean }
  }
}
