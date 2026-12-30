export type Pose =
  | 'idle'
  | 'walk-1'
  | 'walk-2'
  | 'walk-3'
  | 'walk-4'
  | 'walk-5'
  | 'walk-6'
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
