import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseMidi } from '../midi/parser'
import { buildTempoMap } from '../tempo/tempoMap'
import { tutorialCues, tutorialOverlay } from './tutorial'

const mix = { trackMuted: {}, trackSoloed: {} }
it('changes from repeated melody to chord instructions on Carol', () => {
  const project = parseMidi(new Uint8Array(readFileSync('Studio/Carol-Guide.mid')))
  const tempo = buildTempoMap(project.tempoMap, project.ticksPerQuarter)
  const cues = tutorialCues(project, tempo, mix, undefined, 'auto')
  expect(cues.map(c => c.notes.join(' '))).toEqual([
    ...Array(4).fill('Bb A Bb G'), 'G Bb D', 'G Bb Eb', 'G C Eb', 'G Bb D',
  ])
  expect(cues[4].time).toBeCloseTo(6.615)
})

it('aligns a Für Elise cut to the clip and respects muted tracks', () => {
  const project = parseMidi(new Uint8Array(readFileSync('website/capture/fur-elise.mid')))
  const tempo = buildTempoMap(project.tempoMap, project.ticksPerQuarter)
  const range = { startSeconds: 0, endSeconds: 2 }
  const cues = tutorialCues(project, tempo, mix, range, 'right')
  expect(cues[0].notes.join(' ')).toBe('E Eb E Eb')
  range.startSeconds = cues[0].time + 0.01
  expect(tutorialCues(project, tempo, mix, range, 'right')[0].notes[0]).toBe('Eb')
  expect(tutorialCues(project, tempo, { ...mix, trackMuted: { [project.tracks[0].id]: true } }, range, 'right')).toEqual([])
})

it('draws the hook during the rest, then shows the active chord without plus signs', () => {
  const lines: string[] = []
  const ctx = {
    canvas: { width: 1080, height: 1920 },
    save() {}, restore() {}, fillText(text: string) { lines.push(text) },
  } as unknown as CanvasRenderingContext2D
  const draw = tutorialOverlay([{ time: 2, hand: 'left', notes: ['G', 'Bb', 'D'] }], 'Can you play this?')
  draw(ctx, 0)
  expect(lines.splice(0)).toEqual(['Can you play this?'])
  draw(ctx, 2)
  expect(lines).toEqual(['Left hand', 'G  Bb  D'])
})
