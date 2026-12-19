import { expect, it } from 'vitest'
import { scorePosition } from './scoreOverlay'

it('maps source MIDI ticks to a two-measure score at different timebases', () => {
  expect(scorePosition(1535, 384, 1920, 5)).toEqual({page:0,side:0})
  expect(scorePosition(1536, 384, 1920, 5)).toEqual({page:0,side:1})
  expect(scorePosition(7680, 960, 1920, 5)).toEqual({page:1,side:0})
  expect(scorePosition(9600, 480, 1920, 5)).toEqual({page:2,side:0})
  expect(scorePosition(2880, 480, 1440, 3)).toEqual({page:1,side:0})
})
