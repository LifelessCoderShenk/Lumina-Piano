import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '../../store/store'
import { secondsToTick, tickToSeconds } from '../../tempo/tempoMap'
import { playbackEngine } from '../../playback/PlaybackEngine'
import { audioScheduler } from '../../audio/AudioScheduler'
import type { ExportSettings } from '../../export/types'
import styles from './ExportSettings.module.css'

export function ExportRangeControl({ range, onChange }: {
  range: ExportSettings['range']; onChange(range: ExportSettings['range']): void
}) {
  const project = useAppStore((state) => state.projectData)
  const tempo = useAppStore((state) => state.precomputedTempoMap)
  const tick = useAppStore((state) => state.currentTick)
  const playing = useAppStore((state) => state.isPlaying)
  const loopStart = useAppStore((state) => state.loopStartTick)
  const loopEnd = useAppStore((state) => state.loopEndTick)
  const selectedIds = useAppStore((state) => state.selectedNoteIds)
  const [previewing, setPreviewing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const previewToken = useRef(0)
  const ownedPlayback = useRef(false)
  const restoreLoop = useRef<boolean | null>(null)
  const releasePlayback = () => {
    if (ownedPlayback.current) playbackEngine.pause()
    ownedPlayback.current = false
    if (restoreLoop.current !== null) {
      useAppStore.setState({ loopEnabled: restoreLoop.current })
      restoreLoop.current = null
    }
  }
  const duration = project && tempo ? tickToSeconds(project.totalTicks, tempo) : 0
  const current = tempo ? tickToSeconds(tick, tempo) : 0
  const valid = !!range && Number.isFinite(range.startSeconds) && Number.isFinite(range.endSeconds)
    && range.startSeconds >= 0 && range.endSeconds > range.startSeconds && range.endSeconds <= duration + 0.001
  const stop = () => {
    previewToken.current++
    releasePlayback()
    setPreviewing(false)
  }
  useEffect(() => () => {
    previewToken.current++
    releasePlayback()
  }, [])
  useEffect(() => {
    if (previewing && (!valid || current >= range!.endSeconds || !playing)) {
      releasePlayback()
      setPreviewing(false)
    }
  }, [previewing, valid, current, range, playing])
  const update = (next: ExportSettings['range']) => { stop(); setError(null); onChange(next) }
  const preview = async () => {
    if (!valid || !tempo || !range) return
    if (previewing) { stop(); return }
    const token = ++previewToken.current
    setError(null)
    try {
      playbackEngine.pause()
      playbackEngine.seek(secondsToTick(range.startSeconds, tempo))
      await audioScheduler.warmUp()
      if (token !== previewToken.current) return
      restoreLoop.current = useAppStore.getState().loopEnabled
      useAppStore.setState({ loopEnabled: false })
      ownedPlayback.current = true
      playbackEngine.seek(secondsToTick(range.startSeconds, tempo))
      playbackEngine.play()
      setPreviewing(true)
    } catch { setError('Could not preview audio. Try again.'); stop() }
  }
  if (!project || !tempo || duration <= 0) return null
  const selectedNotes = project.tracks.flatMap((track) => track.notes.filter((note) => selectedIds.has(note.id)))
  return <section className={styles.section} aria-label="Export passage">
    <label className={styles.switchRow}>
      <span className={styles.switchLabel}>Export</span>
      <select className={styles.pathInput} value={range ? 'passage' : 'whole'} onChange={(event) => update(event.target.value === 'passage' ? { startSeconds: 0, endSeconds: duration } : undefined)}>
        <option value="whole">Whole piece</option><option value="passage">Selected passage</option>
      </select>
    </label>
    {selectedNotes.length > 0 && <button className={styles.browseButton} type="button" onClick={() => update({
      startSeconds: tickToSeconds(Math.max(0, Math.min(...selectedNotes.map((note) => note.startTick))), tempo),
      endSeconds: tickToSeconds(Math.min(project.totalTicks, Math.max(...selectedNotes.map((note) => note.endTick))), tempo),
    })}>Use selected notes</button>}
    {range && <>
      {tempo && loopEnd > loopStart && loopStart >= 0 && loopEnd <= project.totalTicks &&
        <button className={styles.browseButton} type="button" onClick={() => update({
          startSeconds: tickToSeconds(loopStart, tempo),
          endSeconds: tickToSeconds(loopEnd, tempo),
        })}>Use loop selection</button>}
      {(['startSeconds', 'endSeconds'] as const).map((key) => <div className={styles.pathRow} key={key}>
        <label className={styles.rangeTime}>
          <span>{key === 'startSeconds' ? 'Start (seconds)' : 'End (seconds)'}</span>
          <input className={styles.pathInput} type="number" min="0" max={duration} step="0.01" value={Number.isFinite(range[key]) ? range[key] : ''}
            onChange={(event) => update({ ...range, [key]: event.target.valueAsNumber })} />
        </label>
        <button className={styles.browseButton} type="button" aria-label={key === 'startSeconds' ? 'Set start to playhead' : 'Set end to playhead'} onClick={() => update({ ...range, [key]: Math.min(duration, Math.max(0, Math.round(current * 100) / 100)) })}>Use playhead</button>
      </div>)}
      {!valid ? <p role="alert">Choose an end after the start, within the piece.</p> : <div className={styles.pathRow}>
        <span>{(range.endSeconds - range.startSeconds).toFixed(2)} seconds</span>
        <button className={styles.browseButton} type="button" onClick={() => void preview()}>{previewing ? 'Stop preview' : 'Preview passage'}</button>
      </div>}
      {error && <p role="alert">{error}</p>}
    </>}
  </section>
}
