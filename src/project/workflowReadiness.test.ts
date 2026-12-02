import { beforeEach, expect, it, vi } from 'vitest'
import { Midi } from '@tonejs/midi'
vi.mock('../audio/AudioScheduler', () => ({ audioScheduler: { isReady: () => true, init: vi.fn() } }))
vi.mock('../playback/PlaybackEngine', () => ({ playbackEngine: { init: vi.fn(), seek: vi.fn() }, PlaybackEngineError: class extends Error {} }))
import { loadMidiBytes } from '../midi/loadMidiProject'
import { MoveNotesCommand } from '../commands/MoveNotesCommand'
import { resetStore, useAppStore } from '../store/store'
import { applyLuminaProjectDocument, createLuminaProjectDocument, parseLuminaProject, serializeLuminaProject } from './luminaProject'
import { tickToSeconds } from '../tempo/tempoMap'
beforeEach(() => resetStore())

it('keeps the current edited piece when an imported MIDI contains no notes', async () => {
  const playable = new Midi()
  playable.addTrack().addNote({ midi: 60, ticks: 0, durationTicks: 480, velocity: 0.7 })
  await loadMidiBytes(playable.toArray())
  const note = useAppStore.getState().projectData!.tracks[0].notes[0]
  new MoveNotesCommand([note.id], 2, 10).execute()
  const before = useAppStore.getState().projectData
  const empty = new Midi()
  empty.header.setTempo(100)
  empty.addTrack()
  await expect(loadMidiBytes(empty.toArray())).rejects.toMatchObject({ code: 'NO_NOTES' })
  expect(useAppStore.getState().projectData).toBe(before)
  expect(useAppStore.getState().isProjectLoaded).toBe(true)
})

it('keeps the loaded piece when MIDI parsing fails', async () => {
  const playable = new Midi()
  playable.addTrack().addNote({ midi: 64, ticks: 0, durationTicks: 480, velocity: 0.7 })
  await loadMidiBytes(playable.toArray())
  const before = useAppStore.getState().projectData
  await expect(loadMidiBytes(new Uint8Array([1, 2, 3]))).rejects.toThrow()
  expect(useAppStore.getState().projectData).toBe(before)
})
it('imports, edits, serializes and reopens a dense long MIDI with tempo changes', async () => {
  const midi = new Midi()
  midi.header.setTempo(120)
  midi.header.tempos.push({ ticks: 480 * 1800, bpm: 90 })
  midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4] })
  const track = midi.addTrack()
  for (let i = 0; i < 20000; i++) track.addNote({ midi: 36 + i % 48, ticks: i * 120, durationTicks: 100, velocity: 0.75 })
  await loadMidiBytes(midi.toArray())
  const imported = useAppStore.getState().projectData!
  expect(imported.tracks[0].notes).toHaveLength(20000)
  const first = imported.tracks[0].notes[0]
  new MoveNotesCommand([first.id], 1, 10).execute()
  const edited = structuredClone(useAppStore.getState().projectData!)
  const document = parseLuminaProject(serializeLuminaProject(createLuminaProjectDocument(useAppStore.getState(), 'Long performance')))
  resetStore()
  await applyLuminaProjectDocument(document)
  const state = useAppStore.getState()
  expect(state.projectData).toEqual(edited)
  expect(state.projectData!.tracks[0].notes[0]).toMatchObject({ pitch: first.pitch + 1, startTick: 10 })
  expect(tickToSeconds(state.projectData!.totalTicks, state.precomputedTempoMap!)).toBeGreaterThan(1800)
  expect(state.isPlaying).toBe(false)
}, 15000)
