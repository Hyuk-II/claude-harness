export type FiveHourWindow = { percentUsed: number; resetsAt: string | null }

declare module 'claude-code' {
  interface PluginState {
    'five-hour-band': { window: FiveHourWindow | null; now: number }
  }
}
