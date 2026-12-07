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

it('sets export boundaries from the selected notes without changing the loop', () => {
  const project = useAppStore.getState().projectData!
  useAppStore.setState({ projectData: { ...project, tracks: [{ id: 'piano', name: 'Piano', channel: 0, notes: [
    { id: 'a', pitch: 60, velocity: 80, startTick: 960, endTick: 1440, visualEndTick: 1440 },
    { id: 'b', pitch: 64, velocity: 80, startTick: 1920, endTick: 2400, visualEndTick: 2400 },
    { id: 'c', pitch: 67, velocity: 80, startTick: 0, endTick: 480, visualEndTick: 480 },
  ] }] }, selectedNoteIds: new Set(['a', 'b']), loopStartTick: 0, loopEndTick: 480 })
  const onChange = vi.fn()
  render(<ExportRangeControl range={undefined} onChange={onChange} />)
  fireEvent.click(screen.getByRole('button', { name: 'Use selected notes' }))
  expect(onChange).toHaveBeenCalledWith({ startSeconds: 1, endSeconds: 2.5 })
  expect(useAppStore.getState().loopEndTick).toBe(480)
})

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

it('uses the loop selection with tempo changes', () => {
  const tempoMap = [
    { tick: 0, bpm: 120, microsecondsPerBeat: 500000 },
    { tick: 960, bpm: 60, microsecondsPerBeat: 1000000 },
  ]
  useAppStore.setState({ precomputedTempoMap: buildTempoMap(tempoMap, 480), loopStartTick: 480, loopEndTick: 1920 })
  const onChange = vi.fn()
  render(<ExportRangeControl range={{ startSeconds: 0, endSeconds: 4 }} onChange={onChange} />)
  fireEvent.click(screen.getByRole('button', { name: 'Use loop selection' }))
  expect(onChange).toHaveBeenCalledWith({ startSeconds: 0.5, endSeconds: 3 })
})

it('bypasses looping during preview and restores it when the passage ends', async () => {
  useAppStore.setState({ loopEnabled: true, loopStartTick: 0, loopEndTick: 960 })
  render(<ExportRangeControl range={{ startSeconds: 1, endSeconds: 2 }} onChange={() => undefined} />)
  fireEvent.click(screen.getByRole('button', { name: 'Preview passage' }))
  await waitFor(() => expect(playback.play).toHaveBeenCalledTimes(1))
  expect(useAppStore.getState().loopEnabled).toBe(false)
  act(() => useAppStore.setState({ currentTick: 1920 }))
  await waitFor(() => expect(useAppStore.getState().loopEnabled).toBe(true))
  expect(useAppStore.getState().isPlaying).toBe(false)
})

it('restores looping and pauses when closing an active preview', async () => {
  useAppStore.setState({ loopEnabled: true, loopStartTick: 0, loopEndTick: 960 })
  const view = render(<ExportRangeControl range={{ startSeconds: 1, endSeconds: 2 }} onChange={() => undefined} />)
  fireEvent.click(screen.getByRole('button', { name: 'Preview passage' }))
  await waitFor(() => expect(playback.play).toHaveBeenCalledTimes(1))
  view.unmount()
  expect(useAppStore.getState().loopEnabled).toBe(true)
  expect(useAppStore.getState().isPlaying).toBe(false)
})
