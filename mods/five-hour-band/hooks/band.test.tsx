import { expect, test } from 'claude-code/testing'

import { barSvg, usageColor } from './register'

const RESET = '2026-11-21T20:00:00.000Z'
const resetMs = Date.parse(RESET)
const H = 60 * 60 * 1000

const BAND = {
  plugin: 'five-hour-band',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

function seed(on: any, percentUsed: number, now: number) {
  on('state.get', (_: unknown, e: { key: string }) => ({
    value: {
      value: e.key === 'window' ? { percentUsed, resetsAt: RESET } : now,
      version: 1,
    },
  }))
}

test('사용 색: 0 초록, 50 노랑, 100 빨강', async () => {
  expect(usageColor(0)).toBe('#22c55e')
  expect(usageColor(50)).toBe('#eab308')
  expect(usageColor(100)).toBe('#ef4444')
})

test('vscode: 높이 3.375px, 너비는 band를 채우는 Svg 막대 2개, 사용 색과 파랑', async ($, on) => {
  seed(on, 30, resetMs - 2 * H)
  const ui = await $.ui.mount({ ...BAND, surface: 'vscode' } as any)
  const [used, time] = await ui.findAll({ type: 'Svg' })
  expect(used?.props?.source).toBe(barSvg(0.3, usageColor(30)))
  expect(used?.props?.width).toBeUndefined()
  expect(used?.props?.height).toBe(3.375)
  expect(time?.props?.source).toBe(barSvg(0.6, '#3b82f6'))
  await ui.unmount()
})

for (const surface of ['terminal', 'vscode'] as const) {
  if (surface === 'terminal') test(`${surface}: 사용 30%, 경과 3h이면 사용 3칸, 시간 6칸 파랑, 글자 없음`, async ($, on) => {
    seed(on, 30, resetMs - 2 * H)
    const ui = await $.ui.mount({ ...BAND, surface } as any)
    const used = await ui.find({ type: 'Text', text: /^━{3}$/ })
    expect(used?.props?.color).toBe(usageColor(30))
    const time = await ui.find({ type: 'Text', text: /^━{6}$/ })
    expect(time?.props?.color).toBe('#3b82f6')
    expect(await ui.find({ type: 'Text', text: /[^━]/ })).toBeUndefined()
    await ui.unmount()
  })

  test(`${surface}: 초기화 시각이 지나면 갱신 대기 문구`, async ($, on) => {
    seed(on, 90, resetMs + 1000)
    const ui = await $.ui.mount({ ...BAND, surface } as any)
    expect((await ui.find({ type: 'Text', text: /초기화됨/ }))?.text).toBe(
      '5시간 창 초기화됨, 다음 응답에서 갱신',
    )
    await ui.unmount()
  })
}
