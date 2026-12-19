import type { AppState } from '../store/store'
import { buildScoreDocument, TICKS_PER_QUARTER } from '../transcription/scoreModel'
import { renderScorePage } from '../transcription/scorePage'

export function scorePosition(tick: number, ppq: number, measureTicks: number, count: number) {
  const measure = Math.min(count - 1, Math.floor(tick * TICKS_PER_QUARTER / ppq / measureTicks))
  return { page: Math.floor(measure / 2), side: measure % 2 }
}

export function createScoreOverlay(state: AppState) {
  const project = state.projectData!
  const signature = project.timeSignatures[0]
  const meter = signature ? signature.numerator + '/' + signature.denominator : '4/4'
  if (!['4/4','3/4','6/8'].includes(meter) || project.timeSignatures.some(s => s.numerator + '/' + s.denominator !== meter)) {
    throw new Error('Sheet music export needs one meter throughout (4/4, 3/4 or 6/8).')
  }
  // Use a constant beat clock for engraving. Playback ticks already include tempo changes.
  const ms = 500 / project.ticksPerQuarter
  const solo = Object.values(state.trackSoloed).some(Boolean)
  const notes = project.tracks.filter(t => solo ? state.trackSoloed[t.id] : !state.trackMuted[t.id])
    .flatMap(t => t.notes.map(n => ({
      id: n.id, pitch: n.pitch, velocity: n.velocity, channel: t.channel, sourceId: t.id,
      startMs: n.startTick * ms, endMs: n.endTick * ms,
    })))
  const score = buildScoreDocument(notes, {
    bpm: 120, meter: meter as '4/4' | '3/4' | '6/8', quantization: 'sixteenth', chordNamesEnabled: true,
  })
  let cached = -1
  let image: HTMLImageElement
  return async (ctx: CanvasRenderingContext2D, tick: number) => {
    if (!score.measures.length) return
    const { page, side } = scorePosition(tick, project.ticksPerQuarter, score.ticksPerMeasure, score.measures.length)
    if (page !== cached) {
      image = await renderScorePage(score, page, 940, true)
      cached = page
    }
    const { width, height } = ctx.canvas
    const w = Math.min(width * 0.96, height * 1.04)
    const h = w * image.naturalHeight / image.naturalWidth
    const x = (width - w) / 2
    const y = height * 0.04
    ctx.save()
    const shade = ctx.createLinearGradient(0, y + h, 0, y + h + height * 0.04)
    shade.addColorStop(0, '#05070c')
    shade.addColorStop(1, 'rgba(5,7,12,0)')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, width, y + h + height * 0.04)
    ctx.filter = 'invert(1)'
    ctx.drawImage(image, x, y, w, h)
    ctx.filter = 'none'
    const measures = Math.min(2, score.measures.length - page * 2)
    const span = w * (1 - 56 / 940) / measures
    ctx.fillStyle = '#9edcff'
    ctx.fillRect(x + w * 28 / 940 + side * span, y + h - 6, span, 3)
    ctx.restore()
  }
}
