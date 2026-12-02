import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { resetStore, useAppStore } from '../../store/store'
import { buildTempoMap } from '../../tempo/tempoMap'
const playback = vi.hoisted(() => ({ pause: vi.fn(), seek: vi.fn(), play: vi.fn() }))
vi.mock('../../playback/PlaybackEngine', () => ({ playbackEngine: playback }))
vi.mock('../../audio/AudioScheduler', () => ({ audioScheduler: { warmUp: async () => undefined } }))
import { ExportRangeControl } from './ExportRangeControl'

beforeEach(() => {
  resetStore(); vi.clearAllMocks()
  const tempoMap = [{ tick: 0, bpm: 120, microsecondsPerBeat: 500000 }]
  useAppStore.setState({ projectData: { tracks: [], tempoMap, timeSignatures: [], totalTicks: 3840, ticksPerQuarter: 480 }, precomputedTempoMap: buildTempoMap(tempoMap, 480), currentTick: 1440 })
  playback.pause.mockImplementation(() => useAppStore.setState({ isPlaying: false }))
  playback.seek.mockImplementation((currentTick: number) => useAppStore.setState({ currentTick }))
  playback.play.mockImplementation(() => useAppStore.setState({ isPlaying: true }))
})
afterEach(() => { cleanup(); resetStore() })

it('sets passage boundaries from the playhead in seconds', () => {
  const onChange=vi.fn()
  render(<ExportRangeControl range={{ startSeconds: 0, endSeconds: 4 }} onChange={onChange} />)
  fireEvent.click(screen.getByRole('button', { name: 'Set start to playhead' }))
  expect(onChange).toHaveBeenCalledWith({ startSeconds: 1.5, endSeconds: 4 })
})

it('previews from the selected start and stops at the end', async () => {
  render(<ExportRangeControl range={{ startSeconds: 1, endSeconds: 2 }} onChange={() => undefined} />)
  fireEvent.click(screen.getByRole('button', { name: 'Preview passage' }))
  await waitFor(() => expect(playback.play).toHaveBeenCalledTimes(1))
  expect(playback.seek).toHaveBeenLastCalledWith(960)
  act(() => useAppStore.setState({ currentTick: 1920 }))
  await waitFor(() => expect(useAppStore.getState().isPlaying).toBe(false))
  expect(screen.getByRole('button', { name: 'Preview passage' })).toBeTruthy()
})

it('does not offer playback for an invalid passage', () => {
  render(<ExportRangeControl range={{ startSeconds: 3, endSeconds: 2 }} onChange={() => undefined} />)
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Preview passage' })).toBeNull()
})
