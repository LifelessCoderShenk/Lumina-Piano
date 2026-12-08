import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { commandHistory } from '../../commands'
import { buildTempoMap } from '../../tempo/tempoMap'
import { resetStore, useAppStore } from '../../store/store'
import { CreateNoteEditor } from './CreateNoteEditor'

const project = {
  ticksPerQuarter: 480, totalTicks: 960,
  tempoMap: [{ tick: 0, bpm: 120, microsecondsPerBeat: 500_000 }],
  timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
  tracks: [{ id: 'piano', name: 'Piano', channel: 0, notes: [
    { id: 'note-1', pitch: 60, velocity: 80, startTick: 100, endTick: 400, visualEndTick: 400 },
    { id: 'note-2', pitch: 64, velocity: 42, startTick: 480, endTick: 720, visualEndTick: 720 },
  ] }],
}

describe('CreateNoteEditor', () => {
  beforeEach(() => {
    resetStore(); commandHistory.clear()
    useAppStore.getState().loadProject(project, buildTempoMap(project.tempoMap, project.ticksPerQuarter))
  })
  afterEach(() => { cleanup(); commandHistory.clear(); resetStore() })

  it('groups tools without losing the selected notes', () => {
    useAppStore.getState().selectNotes(['note-1'])
    render(<CreateNoteEditor />)
    expect(screen.getByRole('button', { name: 'Quantize' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Fit timeline' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'View', exact: true }))
    expect(screen.getByRole('button', { name: 'Fit timeline' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Quantize' })).toBeNull()
    expect(useAppStore.getState().selectedNoteIds).toEqual(new Set(['note-1']))
    expect(screen.getByRole('button', { name: 'Undo note edit' })).toBeTruthy()
  })

  it('selects a phrase with shift-click, including simultaneous notes on other tracks', () => {
    useAppStore.getState().loadProject({ ...project, tracks: [...project.tracks, { id: 'left', name: 'Left hand', channel: 1, notes: [{ id: 'bass', pitch: 48, velocity: 60, startTick: 240, endTick: 360, visualEndTick: 360 }] }] }, buildTempoMap(project.tempoMap, 480))
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    fireEvent.click(screen.getByRole('button', { name: 'E4 at tick 480' }), { shiftKey: true })
    expect(useAppStore.getState().selectedNoteIds).toEqual(new Set(['note-1', 'note-2', 'bass']))
    expect(commandHistory.canUndo()).toBe(false)
  })

  it('selects all notes and clears selection without changing the music', () => {
    render(<CreateNoteEditor />)
    const editor = screen.getByRole('region', { name: 'Performance note editor' })
    fireEvent.keyDown(editor, { key: 'a', ctrlKey: true })
    expect(useAppStore.getState().selectedNoteIds).toEqual(new Set(['note-1', 'note-2']))
    fireEvent.keyDown(editor, { key: 'Escape' })
    expect(useAppStore.getState().selectedNoteIds.size).toBe(0)
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Edit grid' }), { key: 'a', ctrlKey: true })
    expect(useAppStore.getState().selectedNoteIds.size).toBe(0)
    expect(commandHistory.canUndo()).toBe(false)
  })

  it('focuses the selected phrase horizontally and vertically, including repeated fits', () => {
    useAppStore.getState().selectNotes(['note-2'])
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'View', exact: true }))
    const timeline = screen.getByLabelText('Note timeline')
    Object.defineProperty(timeline, 'clientWidth', { configurable: true, value: 200 })
    Object.defineProperty(timeline, 'clientHeight', { configurable: true, value: 180 })
    fireEvent.click(screen.getByRole('button', { name: 'Zoom to selected phrase' }))
    expect(timeline.scrollLeft).toBe(200)
    expect(timeline.scrollTop).toBe(310.5)
    timeline.scrollLeft = 0
    timeline.scrollTop = 0
    fireEvent.click(screen.getByRole('button', { name: 'Zoom to selected phrase' }))
    expect(timeline.scrollLeft).toBe(200)
    expect(timeline.scrollTop).toBe(310.5)
    expect(useAppStore.getState().projectData!.tracks[0].notes).toEqual(project.tracks[0].notes)
  })

  it('loops the selected phrase on grid boundaries and toggles it off', () => {
    useAppStore.getState().selectNotes(['note-1', 'note-2'])
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'Playback', exact: true }))
    const button = screen.getByRole('button', { name: 'Loop selected phrase' })
    fireEvent.click(button)
    expect(useAppStore.getState()).toMatchObject({ loopEnabled: true, loopStartTick: 0, loopEndTick: 720, currentTick: 0, isPlaying: false })
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByTestId('note-editor-loop').style.width).toBe('135px')
    fireEvent.click(button)
    expect(useAppStore.getState().loopEnabled).toBe(false)
    expect(screen.queryByTestId('note-editor-loop')).toBeNull()
    expect(useAppStore.getState().selectedNoteIds).toEqual(new Set(['note-1', 'note-2']))
    expect(commandHistory.canUndo()).toBe(false)
  })

  it('replaces the loop with a newly selected phrase and disables the control without notes', () => {
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'Playback', exact: true }))
    const button = screen.getByRole('button', { name: 'Loop selected phrase' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    fireEvent.click(button)
    fireEvent.click(screen.getByRole('button', { name: 'E4 at tick 480' }))
    fireEvent.click(button)
    expect(useAppStore.getState()).toMatchObject({ loopEnabled: true, loopStartTick: 480, loopEndTick: 720, currentTick: 480 })
  })

  it('duplicates a phrase on the grid, selects the copy, and supports undo and redo', () => {
    useAppStore.getState().selectNotes(['note-1', 'note-2'])
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate selected phrase' }))
    const notes = useAppStore.getState().projectData!.tracks[0].notes
    const copies = notes.filter((note) => !['note-1', 'note-2'].includes(note.id))
    expect(copies.map(({ startTick, endTick, pitch, velocity }) => ({ startTick, endTick, pitch, velocity }))).toEqual([
      { startTick: 820, endTick: 1120, pitch: 60, velocity: 80 },
      { startTick: 1200, endTick: 1440, pitch: 64, velocity: 42 },
    ])
    expect(useAppStore.getState().selectedNoteIds).toEqual(new Set(copies.map((note) => note.id)))
    fireEvent.click(screen.getByRole('button', { name: 'Undo note edit' }))
    expect(useAppStore.getState().projectData!.tracks[0].notes).toEqual(project.tracks[0].notes)
    expect(useAppStore.getState().selectedNoteIds).toEqual(new Set(['note-1', 'note-2']))
    fireEvent.click(screen.getByRole('button', { name: 'Redo note edit' }))
    expect(useAppStore.getState().projectData!.tracks[0].notes).toEqual(notes)
  })

  it('duplicates with the keyboard without handling text input shortcuts', () => {
    useAppStore.getState().selectNotes(['note-1'])
    render(<CreateNoteEditor />)
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Edit grid' }), { key: 'd', ctrlKey: true })
    expect(useAppStore.getState().projectData!.tracks[0].notes).toHaveLength(2)
    fireEvent.keyDown(screen.getByRole('region', { name: 'Performance note editor' }), { key: 'd', ctrlKey: true })
    expect(useAppStore.getState().projectData!.tracks[0].notes).toHaveLength(3)
  })

  it('transposes a phrase by an octave without changing its rhythm or dynamics', () => {
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    fireEvent.click(screen.getByRole('button', { name: 'E4 at tick 480' }), { ctrlKey: true })
    fireEvent.click(screen.getByRole('button', { name: 'Transpose up one octave' }))
    expect(useAppStore.getState().projectData?.tracks[0].notes).toEqual(project.tracks[0].notes.map((note) => ({ ...note, pitch: note.pitch + 12 })))
    fireEvent.click(screen.getByRole('button', { name: 'Undo note edit' }))
    expect(useAppStore.getState().projectData?.tracks[0].notes).toEqual(project.tracks[0].notes)
    fireEvent.keyDown(screen.getByRole('region', { name: 'Performance note editor' }), { key: 'ArrowDown', shiftKey: true })
    expect(useAppStore.getState().projectData?.tracks[0].notes.map((note) => note.pitch)).toEqual([48, 52])
  })

  it('blocks an octave move for the entire selection at the keyboard boundary', () => {
    useAppStore.getState().loadProject({ ...project, tracks: [{ ...project.tracks[0], notes: project.tracks[0].notes.map((note, index) => ({ ...note, pitch: index === 0 ? 100 : 60 })) }] }, buildTempoMap(project.tempoMap, 480))
    useAppStore.getState().selectNotes(['note-1', 'note-2'])
    render(<CreateNoteEditor />)
    expect((screen.getByRole('button', { name: 'Transpose up one octave' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.keyDown(screen.getByRole('region', { name: 'Performance note editor' }), { key: 'ArrowUp', shiftKey: true })
    expect(useAppStore.getState().projectData?.tracks[0].notes.map((note) => note.pitch)).toEqual([100, 60])
    expect(commandHistory.canUndo()).toBe(false)
  })

  it('gently quantizes selected notes and restores their timing with undo', () => {
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Quantize strength' }), { target: { value: '50' } })
    fireEvent.click(screen.getByRole('button', { name: 'Quantize' }))
    expect(useAppStore.getState().projectData?.tracks[0].notes[0]).toMatchObject({ startTick: 110, endTick: 410, velocity: 80 })
    expect(useAppStore.getState().projectData?.tracks[0].notes[1].startTick).toBe(480)
    fireEvent.click(screen.getByRole('button', { name: 'Undo note edit' }))
    expect(useAppStore.getState().projectData?.tracks[0].notes[0].startTick).toBe(100)
    fireEvent.click(screen.getByRole('button', { name: 'Redo note edit' }))
    expect(useAppStore.getState().projectData?.tracks[0].notes[0].startTick).toBe(110)
  })

  it('uses the MIDI resolution for its musical grid', () => {
    const highResolution = { ...project, ticksPerQuarter: 960 }
    useAppStore.getState().loadProject(highResolution, buildTempoMap(project.tempoMap, 960))
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    fireEvent.click(screen.getByRole('button', { name: 'Quantize' }))
    expect(useAppStore.getState().projectData?.tracks[0].notes[0]).toMatchObject({ startTick: 0, endTick: 300 })
  })

  it('selects, changes, deletes, and restores notes through undoable commands', () => {
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    const velocity = screen.getByRole('slider', { name: 'Selected note velocity' })
    fireEvent.change(velocity, { target: { value: '110' } })
    fireEvent.pointerUp(velocity)
    expect(useAppStore.getState().projectData?.tracks[0].notes[0].velocity).toBe(110)

    fireEvent.click(screen.getByRole('button', { name: 'Delete selected notes' }))
    expect(useAppStore.getState().projectData?.tracks[0].notes).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Undo note edit' }))
    expect(useAppStore.getState().projectData?.tracks[0].notes[0].velocity).toBe(110)
  })

  it('edits mixed velocities together and restores the gesture with one undo', () => {
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    fireEvent.click(screen.getByRole('button', { name: 'E4 at tick 480' }), { ctrlKey: true })
    expect(screen.getByLabelText('Selected velocity value').textContent).toBe('Mixed')

    const velocity = screen.getByRole('slider', { name: 'Selected note velocity' })
    fireEvent.change(velocity, { target: { value: '96' } })
    expect(screen.getByLabelText('Selected velocity value').textContent).toBe('96')
    fireEvent.pointerUp(velocity)
    expect(useAppStore.getState().projectData?.tracks[0].notes.map((note) => note.velocity)).toEqual([96, 96])

    fireEvent.click(screen.getByRole('button', { name: 'Undo note edit' }))
    expect(useAppStore.getState().projectData?.tracks[0].notes.map((note) => note.velocity)).toEqual([80, 42])
  })

  it('shows note dynamics through velocity-weighted brightness', () => {
    render(<CreateNoteEditor />)
    const louder = screen.getByRole('button', { name: 'C4 at tick 100' })
    const softer = screen.getByRole('button', { name: 'E4 at tick 480' })
    expect(Number(louder.style.getPropertyValue('--velocity-alpha'))).toBeGreaterThan(Number(softer.style.getPropertyValue('--velocity-alpha')))
  })

  it('nudges pitch and timing with arrow keys and supports keyboard undo and redo', () => {
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    const editor = screen.getByRole('region', { name: 'Performance note editor' })

    fireEvent.keyDown(editor, { key: 'ArrowUp' })
    expect(useAppStore.getState().projectData?.tracks[0].notes[0].pitch).toBe(61)
    fireEvent.keyDown(editor, { key: 'ArrowRight' })
    expect(useAppStore.getState().projectData?.tracks[0].notes[0].startTick).toBe(220)

    fireEvent.keyDown(editor, { key: 'z', ctrlKey: true })
    expect(useAppStore.getState().projectData?.tracks[0].notes[0].startTick).toBe(100)
    fireEvent.keyDown(editor, { key: 'y', ctrlKey: true })
    expect(useAppStore.getState().projectData?.tracks[0].notes[0].startTick).toBe(220)
  })

  it('deletes and restores selected notes from the keyboard', () => {
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    const editor = screen.getByRole('region', { name: 'Performance note editor' })

    fireEvent.keyDown(editor, { key: 'Delete' })
    expect(useAppStore.getState().projectData?.tracks[0].notes).toHaveLength(1)
    fireEvent.keyDown(editor, { key: 'z', ctrlKey: true })
    expect(useAppStore.getState().projectData?.tracks[0].notes).toHaveLength(2)
  })

  it('leaves arrow keys available to editor controls', () => {
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'C4 at tick 100' }))
    const velocity = screen.getByRole('slider', { name: 'Selected note velocity' })

    fireEvent.keyDown(velocity, { key: 'ArrowUp' })
    expect(useAppStore.getState().projectData?.tracks[0].notes[0].pitch).toBe(60)
  })

  it('zooms the timeline and can fit the whole take to the viewport', () => {
    useAppStore.getState().loadProject({ ...project, totalTicks: 9_600 }, buildTempoMap(project.tempoMap, project.ticksPerQuarter))
    render(<CreateNoteEditor />)
    fireEvent.click(screen.getByRole('button', { name: 'View', exact: true }))
    const timeline = screen.getByLabelText('Note timeline')
    Object.defineProperty(timeline, 'clientWidth', { configurable: true, value: 1_000 })
    const content = timeline.firstElementChild as HTMLElement
    expect(content.style.width).toBe('1880px')

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in timeline' }))
    expect(content.style.width).toBe('2330px')

    fireEvent.click(screen.getByRole('button', { name: 'Fit timeline' }))
    expect(content.style.width).toBe('1000px')
    expect(timeline.scrollLeft).toBe(0)
  })

  it('shows playback position and seeks when the empty timeline is clicked', () => {
    useAppStore.getState().setCurrentTick(240)
    render(<CreateNoteEditor />)
    expect(screen.getByTestId('note-editor-playhead').style.left).toBe('45px')

    const content = screen.getByLabelText('Note timeline').firstElementChild as HTMLElement
    fireEvent.pointerDown(content, { clientX: 90 })
    expect(useAppStore.getState().currentTick).toBe(480)
    expect(screen.getByTestId('note-editor-playhead').style.left).toBe('90px')
  })

  it('keeps the playhead visible while playback advances', () => {
    render(<CreateNoteEditor />)
    const timeline = screen.getByLabelText('Note timeline')
    Object.defineProperty(timeline, 'clientWidth', { configurable: true, value: 200 })
    act(() => useAppStore.setState({ currentTick: 900, isPlaying: true }))
    expect(timeline.scrollLeft).toBeGreaterThan(0)
  })
})
