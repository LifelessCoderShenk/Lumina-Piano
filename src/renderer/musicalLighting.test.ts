import { expect, it } from 'vitest'
import { MusicalLighting } from './musicalLighting'

function chord(fps: number, velocity: number) {
  const light = new MusicalLighting()
  light.update(0, 0, 0)
  for (let i = 1; i <= fps; i++) light.update(i / fps, 4 * velocity ** 2, 4 * velocity ** 2)
  return light
}

it('responds to velocity and limits dense chords', () => {
  const soft = chord(60, 0.2)
  const forte = chord(60, 1)
  expect(forte.phrase).toBeGreaterThan(soft.phrase)
  expect(forte.accent).toBeGreaterThan(soft.accent)
  forte.update(1.25, 88, 88)
  expect(forte.accent).toBeLessThanOrEqual(1)
})

it('matches frame rates and fades accents faster than the phrase', () => {
  const light = chord(60, 0.9)
  expect(light.phrase).toBeCloseTo(chord(30, 0.9).phrase, 8)
  light.update(1.3, 0, 0)
  expect(light.accent).toBeLessThan(light.phrase)
  light.update(0, 0, 0)
  expect(light.phrase).toBe(0)
  expect(light.accent).toBe(0)
})
