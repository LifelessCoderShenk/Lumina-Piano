import type { ProjectData, PianoHand } from '../midi/types'
import { tickToSeconds, type PrecomputedTempoMap } from '../tempo/tempoMap'
import type { TrackSlice } from '../store/types'
import type { ExportSettings } from './types'

export interface Tutorial {
  hook: string
  focus: PianoHand | 'auto' | 'off'
}

type Cue = { time: number; hand: PianoHand; notes: string[] }
const names = 'C Db D Eb E F Gb G Ab A Bb B'.split(' ')

export function tutorialCues(project: ProjectData, tempo: PrecomputedTempoMap,
  mix: Pick<TrackSlice, 'trackMuted' | 'trackSoloed'>, range: ExportSettings['range'], focus: Tutorial['focus']) {
  if (focus === 'off') return []
  const solo = Object.values(mix.trackSoloed).some(Boolean)
  const events = project.tracks.flatMap(track => {
    if (solo ? !mix.trackSoloed[track.id] : mix.trackMuted[track.id]) return []
    const named = /\b(left|lh|bass)\b/i.test(track.name) ? 'left'
      : /\b(right|rh|treble)\b/i.test(track.name) ? 'right' : undefined
    return track.notes.map(note => ({
      time: tickToSeconds(note.startTick, tempo) - (range?.startSeconds ?? 0),
      pitch: note.pitch,
      hand: note.fingering?.hand ?? named ?? (note.pitch < 60 ? 'left' : 'right') as PianoHand,
    }))
  }).filter(e => e.time >= 0 && (!range || e.time < range.endSeconds - range.startSeconds))
    .sort((a,b) => a.time - b.time)
  const cues: Cue[] = []
  const hasRight = events.some(e => e.hand === 'right')
  let melody: Cue | undefined
  let chordUntil = 0
  for (let i = 0; i < events.length;) {
    const time = events[i].time
    let end = i + 1
    while (end < events.length && events[end].time - time < 0.035) end++
    const group = events.slice(i, end)
    i = end
    const left = group.filter(e => e.hand === 'left')
    if (left.length >= 2) chordUntil = time + 1.1
    if (focus === 'auto' && time < chordUntil && !left.length) continue
    const hand = focus === 'auto' ? (!hasRight || left.length >= 2 ? 'left' : 'right') : focus
    const notes = group.filter(e => e.hand === hand).sort((a,b) => a.pitch - b.pitch).map(e => names[e.pitch % 12])
    if (!notes.length) continue
    if (notes.length === 1 && melody && melody.hand === hand && melody.notes.length < 4 && time - melody.time < 2) {
      melody.notes.push(...notes)
    } else {
      const cue = { time, hand, notes }
      cues.push(cue)
      melody = notes.length === 1 ? cue : undefined
    }
  }
  return cues
}

export function tutorialOverlay(cues: Cue[], hook: string) {
  let index = -1
  return (ctx: CanvasRenderingContext2D, time: number) => {
    while (index + 1 < cues.length && cues[index + 1].time <= time + 0.12) index++
    const cue = cues[index]
    const intro = hook.trim() && time < 2
    if (!intro && (!cue || time - cue.time > 3)) return
    const { width, height } = ctx.canvas
    const size = Math.min(width * 0.064, height * 0.085)
    ctx.save()
    ctx.textAlign = 'center'
    ctx.fillStyle = 'white'
    ctx.shadowColor = 'black'
    ctx.shadowBlur = size * 0.22
    ctx.font = '600 ' + size * 0.72 + 'px sans-serif'
    if (intro) ctx.fillText(hook.trim(), width / 2, height * 0.14, width * 0.88)
    if (cue && time - cue.time <= 3) {
      ctx.font = '500 ' + size * 0.52 + 'px sans-serif'
      ctx.fillText(cue.hand === 'left' ? 'Left hand' : 'Right hand', width / 2, height * 0.23)
      ctx.font = '500 ' + size + 'px sans-serif'
      ctx.fillText(cue.notes.join('  '), width / 2, height * 0.23 + size * 1.2, width * 0.88)
    }
    ctx.restore()
  }
}
