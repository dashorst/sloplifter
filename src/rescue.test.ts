import { expect, test } from 'vitest'
import { initial, step } from './game'
import { allPickedUp } from './rescue'
import { loadout } from './upgrades'
import { reward } from './campaign'

test.each([false, true])('a skid casualty still allows a reduced payout, cave=%s', cave => {
  const f = {
    ...initial(cave ? 'high-pass' : 'rising-tide', loadout(['seats', 'seat3'])),
    x: cave ? 98 : 74,
    y: 0.004,
    vy: -0.4,
  }
  for (let i = 0; i < 140; i++) step(f, 0, 0)
  expect(f.aboard).toBe(2)
  expect(allPickedUp(f)).toBe(true)
  expect(f.end).toBe('')
  f.x = 0
  f.y = cave ? 0 : 3
  for (let i = 0; i < 250; i++) step(f, 0, 0)
  expect(f.end).toBe('Mission complete')
  expect(f.saved).toBe(2)
  expect(reward(f.saved, true, f.mission.passengers - f.people.length)).toBe(50)
})
test('late loss reduces the payout for earlier deliveries', () => {
  const f = { ...initial(), saved: 2, exited: 2, ticksLeft: 1 }
  for (const p of f.people.slice(0, 2)) p.safe = true
  step(f, 0, 0)
  expect(f.end).toBe('Mission complete')
  expect(reward(f.saved, true, 3 - f.people.length)).toBe(50)
})
test('multiple losses allow one rescue but no survivors means failure', () => {
  const f = { ...initial(), x: 71, y: 1 }
  function shoot() {
    f.shots.push({ x: f.people[0].x, y: 0.6, vx: 0, vy: 0, enemy: false })
    step(f, 0, 0)
  }
  shoot()
  shoot()
  expect(f.people).toHaveLength(1)
  expect(f.end).toBe('')
  shoot()
  expect(f.people).toHaveLength(0)
  expect(f.end).toBe('No survivors')
  expect(reward(1, true, 2)).toBe(25)
  expect(reward(0, false, 3)).toBe(0)
  expect(reward(3, true, 0)).toBe(400)
})
