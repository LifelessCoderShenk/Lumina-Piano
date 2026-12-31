import { useEffect, useMemo, useState } from 'react'
import type { ExportSettings as Job } from '../../export/types'
import { tutorialCues, type Tutorial } from '../../export/tutorial'
import controls from './ExportSettings.module.css'
import { CircleAlert } from 'lucide-react'

import { AppIcon } from '../AppIcon/AppIcon'
import { ExportComplete } from './ExportComplete'
import { ExportProgress } from './ExportProgress'
import { ExportSettings } from './ExportSettings'
import { ExportSheetShell } from './ExportSheetShell'
import { useExportState } from './useExportState'
import styles from './ExportModal.module.css'
import { useAppStore } from '../../store/store'
import { resolveExportDimensions } from '../../export/exportDimensions'
import { ExportRangeControl } from './ExportRangeControl'
import { ExportFormatControl } from './ExportFormatControl'
import { tickToSeconds } from '../../tempo/tempoMap'

export interface ExportModalProps {
  isOpen: boolean
  onClose(): void
  variant?: 'modal' | 'sheet'
}

export function ExportModal({ isOpen, onClose, variant = 'modal' }: ExportModalProps) {
  const visualizerSettings = useAppStore((store) => store.visualizerSettings)
  const project = useAppStore((store) => store.projectData)
  const tempo = useAppStore((store) => store.precomputedTempoMap)
  const dimensions = resolveExportDimensions(visualizerSettings.resolution, visualizerSettings.aspectRatio)
  const formatLabel = `${dimensions.width} × ${dimensions.height} · ${visualizerSettings.framerate} fps · MP4`
  const {
    browseOutputPath,
    cancelExport,
    ensureDefaultOutputPath,
    openFile,
    resetTransientState,
    setIncludeAudio,
    setQuality,
    setRange,
    setOutputPath,
    startExport,
    state,
  } = useExportState()

  const [queue, setQueue] = useState<Job[]>([])
  const [guide, setGuide] = useState<Tutorial>({ hook: '', focus: 'off' })
  const muted = useAppStore(s => s.trackMuted)
  const soloed = useAppStore(s => s.trackSoloed)
  const cues = useMemo(() => project && tempo ? tutorialCues(project, tempo,
    { trackMuted: muted, trackSoloed: soloed }, state.range, guide.focus) : [],
    [project, tempo, muted, soloed, state.range, guide.focus])
  const tutorial = guide.hook.trim() || guide.focus !== 'off' ? guide : undefined
  useEffect(() => { setQueue([]) }, [project, isOpen])
  const isExporting = state.phase === 'exporting'
  const canDismiss = !isExporting
  const duration = project && tempo ? tickToSeconds(project.totalTicks, tempo) : 0
  const invalidRange = state.range != null && (!Number.isFinite(state.range.startSeconds) || !Number.isFinite(state.range.endSeconds)
    || state.range.startSeconds < 0 || state.range.endSeconds <= state.range.startSeconds || state.range.endSeconds > duration + 0.001)
  const duplicate = queue.some(job => job.outputPath.toLowerCase() === state.outputPath.trim().toLowerCase())
  const startDisabled = duplicate || state.outputPath.trim().length === 0 || invalidRange

  useEffect(() => {
    if (!isOpen) {
      if (!isExporting) {
        resetTransientState()
      }
      return
    }

    void ensureDefaultOutputPath()
  }, [ensureDefaultOutputPath, isExporting, isOpen, resetTransientState])


  const content = useMemo(() => {
    if (state.phase === 'complete') {
      return (
        <ExportComplete
          openError={state.errorMessage}
          completedFilePath={state.completedFilePath}
          onClose={() => {
            resetTransientState()
            onClose()
          }}
          onOpenFile={openFile}
        />
      )
    }

    if (state.phase === 'exporting') {
      return (
        <ExportProgress
          estimatedSecondsRemaining={state.estimatedSecondsRemaining}
          framesRendered={state.framesRendered}
          formatSummary={state.formatSummary}
          includeAudio={state.includeAudio}
          onCancel={cancelExport}
          phaseLabel={state.phaseLabel}
          progress={state.progress}
          totalFrames={state.totalFrames}
        />
      )
    }

    if (state.phase === 'error') {
      return (
        <div className={styles.errorState}>
          <div className={styles.errorBanner}>
            <AppIcon className={styles.errorIcon} icon={CircleAlert} size={20} />
            <div className={styles.errorText}>
              <strong>Export failed</strong>
              <span>{state.errorMessage ?? 'Export failed'}</span>
            </div>
          </div>

          <div className={styles.errorActions}>
            <button
              className={styles.retryButton}
              onClick={resetTransientState}
              type="button"
            >
              Try Again
            </button>
            <button
              className={styles.secondaryButton}
              onClick={() => {
                resetTransientState()
                onClose()
              }}
              type="button"
            >
              Close
            </button>
          </div>
        </div>
      )
    }

    return (
      <ExportSettings
        formatLabel={formatLabel}
        quality={state.quality}
        onQualityChange={setQuality}
        includeAudio={state.includeAudio}
        onBrowse={() => {
          void browseOutputPath()
        }}
        onIncludeAudioChange={setIncludeAudio}
        onOutputPathChange={setOutputPath}
        onStartExport={() => {
          void startExport(queue, tutorial, () => setQueue(items => items.slice(1)))
        }}
        outputPath={state.outputPath}
        startDisabled={startDisabled}
      ><ExportFormatControl includeAudio={state.includeAudio} range={state.range} /><ExportRangeControl range={state.range} onChange={setRange} />
        <details className={controls.section}>
          <summary style={{ cursor: 'pointer' }}>Shorts · Hook and MIDI tutorial</summary>
          <div className={controls.section} style={{ marginTop: 12 }}>
            <input className={controls.pathInput} aria-label="Opening hook" maxLength={48}
              placeholder="Opening hook (first 2 seconds)" value={guide.hook}
              onChange={e => setGuide({ ...guide, hook: e.target.value })} />
            <select className={controls.pathInput} aria-label="Tutorial captions" value={guide.focus}
              onChange={e => setGuide({ ...guide, focus: e.target.value as Tutorial['focus'] })}>
              <option value="off">No note captions</option>
              <option value="auto">Auto · melody and left chords</option>
              <option value="right">Right hand</option>
              <option value="left">Left hand</option>
            </select>
            {guide.focus !== 'off' && <div className={controls.formatSummary} style={{ maxHeight: 96, overflow: 'auto' }}>
              {cues.length ? cues.map(c => <div key={c.time}>{c.time.toFixed(2)}s · {c.hand} · {c.notes.join(' ')}</div>) : 'No matching notes in this clip'}
            </div>}
          </div>
        </details>
        <div className={controls.section}>
          <button type="button" className={controls.browseButton} disabled={startDisabled || !/\.mp4$/i.test(state.outputPath.trim())}
            onClick={() => {
              setQueue([...queue, { range: state.range, includeAudio: state.includeAudio,
                quality: state.quality, outputPath: state.outputPath.trim(), tutorial }])
              setOutputPath('')
            }}>Queue this cut and prepare another</button>
          {queue.length > 0 && <div className={controls.formatSummary}>
            Start Export renders queued cuts then the current cut using the same visual settings. Choose a new filename for each cut. Closing clears the queue.
            {queue.map(job => <div key={job.outputPath} style={{ overflowWrap: 'anywhere' }}>
              {job.outputPath} <button type="button" onClick={() => setQueue(queue.filter(j => j !== job))}>Remove</button>
            </div>)}
            {duplicate && <strong>Filename already queued</strong>}
          </div>}
        </div>
      </ExportSettings>
    )
  }, [
    queue, tutorial, guide, cues, duplicate,
    setRange,
    formatLabel,
    browseOutputPath,
    cancelExport,
    onClose,
    openFile,
    resetTransientState,
    setIncludeAudio,
    setQuality,
    setOutputPath,
    startDisabled,
    startExport,
    state,
  ])

  return (
    <ExportSheetShell
      canDismiss={canDismiss}
      isOpen={isOpen}
      onClose={() => {
        if (!canDismiss) {
          return
        }
        resetTransientState()
        onClose()
      }}
      title="Export Video"
      variant={variant}
    >
      {content}
    </ExportSheetShell>
  )
}
