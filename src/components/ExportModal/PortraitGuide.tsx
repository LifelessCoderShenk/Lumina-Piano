import { useMemo } from 'react'
import { resolveExportDimensions } from '../../export/exportDimensions'
import { portraitFrame, portraitInset } from '../../export/performance'
import type { ExportSettings } from '../../export/types'
import { HAND_KEYBOARD_ASPECT_RATIO } from '../../renderer/layoutConstants'
import { getBlackKeyWidth, getWhiteKeyWidth, isBlackKey, pitchToKeyX, PIANO_MIN_PITCH, PIANO_MAX_PITCH } from '../../renderer/pianoMath'
import { useAppStore } from '../../store/store'
import { secondsToTick } from '../../tempo/tempoMap'
import styles from './ExportSettings.module.css'

const pitches = Array.from({ length: PIANO_MAX_PITCH - PIANO_MIN_PITCH + 1 }, (_, i) => i + PIANO_MIN_PITCH)
  .sort((a, b) => Number(isBlackKey(a)) - Number(isBlackKey(b)))

export function PortraitGuide({ range }: { range?: ExportSettings['range'] }) {
  const projectData = useAppStore(s => s.projectData)
  const tempo = useAppStore(s => s.precomputedTempoMap)
  const trackMuted = useAppStore(s => s.trackMuted)
  const trackSoloed = useAppStore(s => s.trackSoloed)
  const settings = useAppStore(s => s.visualizerSettings)
  const update = useAppStore(s => s.setVisualizerSettings)
  const { width, height } = resolveExportDimensions(settings.resolution, '9:16')
  const inset = portraitInset(settings.portraitBottomSpace)
  const guide = useMemo(() => {
    if (!projectData || !tempo) return null
    const counts = new Map<number, number>()
    const start = range ? secondsToTick(range.startSeconds, tempo) : 0
    const end = range ? secondsToTick(range.endSeconds, tempo) : projectData.totalTicks
    const frame = portraitFrame({ projectData, trackMuted, trackSoloed }, start, end, width, counts)
    return frame && { ...frame, counts }
  }, [projectData, tempo, range, trackMuted, trackSoloed, width])

  if (!guide) return <p className={styles.formatSummary}>No played keys in this range.</p>
  const { sourceWidth, offset, counts } = guide
  const keyHeight = Math.round(sourceWidth / HAND_KEYBOARD_ASPECT_RATIO)
  const bottom = Math.round(height * inset)
  const line = height - keyHeight - bottom
  const peak = Math.max(1, ...counts.values())
  const margin = Math.round(inset * 100)
  return <div className={styles.portraitGuide}>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Keyboard crop and note frequency by pitch">
      {pitches.map(pitch => {
        const black = isBlackKey(pitch)
        const x = pitchToKeyX(pitch, sourceWidth) - offset
        const size = black ? getBlackKeyWidth(sourceWidth) : getWhiteKeyWidth(sourceWidth)
        const bar = Math.sqrt((counts.get(pitch) ?? 0) / peak) * line * 0.8
        return <g key={pitch}>
          <rect x={x} y={line} width={size} height={keyHeight * (black ? 0.6 : 1)}
            fill={black ? '#10131a' : '#e8eef8'} stroke="#10131a" strokeWidth={width / 750} />
          <rect x={x + size * 0.25} y={line - bar} width={size * 0.5} height={bar} fill="#74caff" />
        </g>
      })}
      <rect y={height - bottom} width={width} height={bottom} fill="#243649" />
    </svg>
    <div>
      <strong>Keyboard framing</strong>
      <p className={styles.formatSummary}>Bars show how often each key plays.</p>
      <label>Space below keys · {margin}%
        <input type="range" min="0" max="20" step="1" value={margin}
          aria-label="Space below keys" aria-valuetext={margin + '%'}
          onChange={event => update({ portraitBottomSpace: Number(event.target.value) })} />
      </label>
    </div>
  </div>
}
