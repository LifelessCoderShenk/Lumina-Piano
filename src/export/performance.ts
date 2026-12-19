import { getWhiteKeyIndex, PIANO_WHITE_KEY_COUNT } from '../renderer/pianoMath'
import type { AppState } from '../store/store'

export function portraitInset(percent = 12) {
  return Number.isFinite(percent) ? Math.max(0, Math.min(20, percent)) / 100 : 0.12
}

export function portraitFrame(
  state: Pick<AppState, 'projectData' | 'trackMuted' | 'trackSoloed'>,
  start: number, end: number, width: number, counts?: Map<number, number>,
) {
  const solo = Object.values(state.trackSoloed).some(Boolean)
  const keys = PIANO_WHITE_KEY_COUNT
  let left = keys
  let right = 0
  for (const track of state.projectData?.tracks ?? []) {
    if (solo ? !state.trackSoloed[track.id] : state.trackMuted[track.id]) continue
    for (const note of track.notes) {
      if (note.startTick >= end || Math.max(note.endTick, note.sustainEndTick ?? 0) <= start) continue
      counts?.set(note.pitch, (counts.get(note.pitch) ?? 0) + 1)
      const x = getWhiteKeyIndex(note.pitch)
      left = Math.min(left, x - 3)
      right = Math.max(right, x + 4)
    }
  }
  if (left >= right) return null
  const span = Math.min(keys, Math.max(24, right - left))
  const sourceWidth = Math.round(width * keys / span)
  const center = (left + right) / 2
  const offset = Math.round(Math.max(0, Math.min(sourceWidth - width, center * sourceWidth / keys - width / 2)))
  return { sourceWidth, offset }
}


// Four staggered delays scatter reflections across the stereo field. The
// orthogonal feedback mix preserves energy before damping and decay.
export function addPianoRoom(buffer: AudioBuffer, startSample = 0, amount = 35) {
  const rate = buffer.sampleRate
  const wet = Math.max(0, Math.min(100, Number.isFinite(amount) ? amount : 35)) / 100
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
  const left = channels[0]
  const right = channels[1] ?? left
  const lines = [29.7, 37.1, 41.1, 53.3].map(ms => new Float32Array(Math.max(1, Math.round(rate * ms / 1000))))
  const gains = lines.map(line => Math.pow(0.001, line.length / (rate * (0.62 + wet * 0.66))))
  const positions = new Int32Array(4)
  const filtered = new Float64Array(4)
  const damping = 1 - Math.exp(-2 * Math.PI * 4700 / rate)
  const fadeIn = Math.max(1, Math.round(rate * 0.005))
  const fadeOut = Math.max(1, Math.round(rate * 0.045))
  let peak = 0
  for (let i = 0; i < left.length; i++) {
    const l = left[i]
    const r = right[i]
    let sum = 0
    for (let j = 0; j < 4; j++) {
      filtered[j] += damping * (lines[j][positions[j]] - filtered[j])
      sum += filtered[j]
    }
    for (let j = 0; j < 4; j++) {
      const input = j === 0 ? l : j === 1 ? r : j === 2 ? -r : l
      lines[j][positions[j]] = input + gains[j] * (filtered[j] - 0.5 * sum)
      if (++positions[j] === lines[j].length) positions[j] = 0
    }
    // Pre-roll feeds the room but must never determine the excerpt's gain.
    if (i < startSample) continue
    const edge = Math.min(1, startSample ? (i - startSample) / fadeIn : 1, (left.length - 1 - i) / fadeOut)
    const fade = edge * edge * (3 - 2 * edge)
    left[i] = (l + wet * 0.36 * (filtered[0] - filtered[2])) * fade
    if (right !== left) right[i] = (r + wet * 0.36 * (filtered[1] + filtered[3])) * fade
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
  }
  // A single gain keeps the original dynamics and stereo balance intact.
  if (peak > 0.89) {
    const gain = 0.89 / peak
    for (const data of channels) {
      for (let i = startSample; i < data.length; i++) data[i] *= gain
    }
  }
}
