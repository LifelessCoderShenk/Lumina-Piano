import { expect, it } from 'vitest'
import type { AppState } from '../store/store'
import { addPianoRoom, portraitFrame, portraitInset } from './performance'

it('frames sustained notes while ignoring muted tracks and later phrases', () => {
  const state = {
    trackSoloed: {}, trackMuted: { bass: true },
    projectData: { tracks: [
      { id: 'bass', notes: [{ pitch: 21, startTick: 0, endTick: 100 }] },
      { id: 'solo', notes: [
        { pitch: 108, startTick: 0, endTick: 5, sustainEndTick: 40 },
        { pitch: 21, startTick: 50, endTick: 60 },
      ] },
    ] },
  } as unknown as AppState
  const counts = new Map<number, number>()
  expect(portraitFrame(state, 10, 50, 1080, counts)).toEqual({ sourceWidth: 2340, offset: 1260 })
  expect([...counts]).toEqual([[108, 1]])
  expect(portraitFrame(state, 40, 50, 1080)).toBeNull()
  expect(portraitFrame(state, 10, 60, 1080)).toEqual({ sourceWidth: 1080, offset: 0 })
})

it('keeps the portrait guide and export inside the supported keyboard inset', () => {
  expect(portraitInset()).toBe(0.12)
  expect(portraitInset(17)).toBe(0.17)
  expect(portraitInset(-1)).toBe(0)
  expect(portraitInset(25)).toBe(0.2)
  expect(portraitInset(Number.NaN)).toBe(0.12)
})

function impulse() {
  const samples = [new Float32Array(2000), new Float32Array(2000)]
  samples[0][0] = 1
  samples[1][0] = 0.5
  const buffer = { numberOfChannels: 2, sampleRate: 1000, getChannelData: (i: number) => samples[i] } as AudioBuffer
  return { samples, buffer }
}

it('preserves the attack balance and produces a fading stereo tail', () => {
  const { samples: [left, right], buffer } = impulse()
  addPianoRoom(buffer)
  expect(left[0]).toBeCloseTo(0.89)
  expect(right[0]).toBeCloseTo(0.445)
  expect(left[30]).toBeGreaterThan(0)
  expect(right[30]).toBe(0)
  expect(left.slice(120, 400).some(x => Math.abs(x) > 0.001)).toBe(true)
  expect(left.slice(1500).every(x => Math.abs(x) < 0.0001)).toBe(true)
})

it('ignores peaks outside the clip and smooths both cut points', () => {
  const { samples: [left], buffer } = impulse()
  left[0] = 5
  left.fill(0.6, 500)
  addPianoRoom(buffer, 500, 0)
  expect(left[500]).toBe(0)
  expect(left[510]).toBeCloseTo(0.6)
  expect(left[1999]).toBe(0)
})
