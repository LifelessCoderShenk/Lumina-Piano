import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { resetStore, useAppStore } from '../../store/store'
import { TrackList } from './TrackList'

afterEach(() => { cleanup(); resetStore() })

it('selects a track independently and exposes mute and solo state', () => {
  resetStore()
  const note = { id: 'left-note', pitch: 48, velocity: 80, startTick: 0, endTick: 480, visualEndTick: 480 }
  useAppStore.setState({ projectData: {
    ticksPerQuarter: 480, totalTicks: 480, tempoMap: [], timeSignatures: [],
    tracks: [
      { id: 'left', name: 'Left hand', channel: 0, notes: [note] },
      { id: 'right', name: 'Right hand', channel: 1, notes: [{ ...note, id: 'right-note', pitch: 72 }] },
    ],
  } })
  render(<TrackList />)
  fireEvent.click(screen.getByRole('button', { name: 'Select notes in Left hand' }))
  expect(useAppStore.getState().selectedNoteIds).toEqual(new Set(['left-note']))
  const mute = screen.getByRole('button', { name: 'Mute Left hand' })
  fireEvent.click(mute)
  expect(mute.getAttribute('aria-pressed')).toBe('true')
  const solo = screen.getByRole('button', { name: 'Solo Right hand' })
  fireEvent.click(solo)
  expect(solo.getAttribute('aria-pressed')).toBe('true')
  expect(useAppStore.getState().trackSoloed.right).toBe(true)
})
