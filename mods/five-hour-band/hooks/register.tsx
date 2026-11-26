import { atom, read, update } from 'claude-code'
import type { Register, SessionRateLimit } from 'claude-code'

import type { FiveHourWindow } from '../types'

const WINDOW_MS = 5 * 60 * 60 * 1000
const BAR_CELLS = 10

const windowAtom = atom({ plugin: 'five-hour-band', key: 'window' } as const, null)
const nowAtom = atom({ plugin: 'five-hour-band', key: 'now' } as const, 0)

function pickFiveHour(limits: SessionRateLimit[]): FiveHourWindow | null {
  const w = limits.find(l => l.kind === 'five_hour')
  return w ? { percentUsed: w.percentUsed, resetsAt: w.resetsAt ?? null } : null
}

const GREEN = [0x22, 0xc5, 0x5e]
const YELLOW = [0xea, 0xb3, 0x08]
const RED = [0xef, 0x44, 0x44]
const TIME_BLUE = '#3b82f6'
const TRACK_GRAY = '#929292'

// VSCode 등 그래픽 화면의 막대 두께 (CSS px). 실측 1.5px의 1.5배를 한 번 더 1.5배 (2026-11-21 사용자 요청)
const BAR_PX_HEIGHT = 3.375
// 막대 길이는 band 너비를 채운다 (2026-11-26 사용자 요청). Svg는 width를 주지 않으면
// 마크업 너비를 칸 너비까지만 쓰므로, 마크업 너비를 칸보다 넓게 두고 비율 고정을 끈다
const BAR_MARKUP_WIDTH = 4000

export function barSvg(fraction: number, color: string): string {
  const fill = Math.min(Math.max(fraction, 0), 1) * BAR_MARKUP_WIDTH
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${BAR_MARKUP_WIDTH}" height="${BAR_PX_HEIGHT}" viewBox="0 0 ${BAR_MARKUP_WIDTH} ${BAR_PX_HEIGHT}" preserveAspectRatio="none">` +
    `<rect width="${BAR_MARKUP_WIDTH}" height="${BAR_PX_HEIGHT}" fill="${TRACK_GRAY}"/>` +
    `<rect width="${fill.toFixed(2)}" height="${BAR_PX_HEIGHT}" fill="${color}"/>` +
    `</svg>`
  )
}

// 사용량 0 → 초록, 50 → 노랑, 100 → 빨강 사이를 선형 보간한다
export function usageColor(percentUsed: number): string {
  const p = Math.min(Math.max(percentUsed, 0), 100) / 50
  const [from, to, t] = p <= 1 ? [GREEN, YELLOW, p] : [YELLOW, RED, p - 1]
  const hex = from.map((c, i) => Math.round(c + (to[i] - c) * t).toString(16).padStart(2, '0'))
  return `#${hex.join('')}`
}

function filledCells(fraction: number): number {
  return Math.round(Math.min(Math.max(fraction, 0), 1) * BAR_CELLS)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const usage = await $.session.usage()
    await update($, windowAtom, () => pickFiveHour(usage.rateLimits))
    const now = await $.clock.now()
    await update($, nowAtom, () => now)

    $.clock.every(60_000, async () => {
      const t = await $.clock.now()
      await update($, nowAtom, () => t)
    })

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) {
      await update($, windowAtom, () => pickFiveHour(e.rateLimits))
      const now = await $.clock.now()
      await update($, nowAtom, () => now)
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const w = await read($, windowAtom)
    if (w === null || w.resetsAt === null) return next(e)

    const { Box, Text } = $.ui.resolve(e)
    const now = await read($, nowAtom)
    const resetAt = Date.parse(w.resetsAt)

    if (now >= resetAt) {
      return (
        <Box>
          <Text dimColor>5시간 창 초기화됨, 다음 응답에서 갱신</Text>
        </Box>
      )
    }

    const elapsedMs = WINDOW_MS - (resetAt - now)
    const usedFraction = w.percentUsed / 100
    const timeFraction = elapsedMs / WINDOW_MS

    if (e.surface !== 'terminal') {
      const { Svg } = $.ui.resolve(e)
      return (
        <Box flexDirection="row" columnGap={2} width="100%">
          <Box flexGrow={1} flexShrink={1} width={0} minWidth={0}>
            <Svg
              source={barSvg(usedFraction, usageColor(w.percentUsed))}
              alt="5시간 창 사용량"
              height={BAR_PX_HEIGHT}
            />
          </Box>
          <Box flexGrow={1} flexShrink={1} width={0} minWidth={0}>
            <Svg source={barSvg(timeFraction, TIME_BLUE)} alt="5시간 창 경과 시간" height={BAR_PX_HEIGHT} />
          </Box>
        </Box>
      )
    }

    const usedCells = filledCells(usedFraction)
    const timeCells = filledCells(timeFraction)

    return (
      <Box flexDirection="row" gap={2}>
        <Text>
          <Text color={usageColor(w.percentUsed)}>{'━'.repeat(usedCells)}</Text>
          <Text dimColor>{'━'.repeat(BAR_CELLS - usedCells)}</Text>
        </Text>
        <Text>
          <Text color={TIME_BLUE}>{'━'.repeat(timeCells)}</Text>
          <Text dimColor>{'━'.repeat(BAR_CELLS - timeCells)}</Text>
        </Text>
      </Box>
    )
  })
}
