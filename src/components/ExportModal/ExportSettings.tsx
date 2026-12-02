import styles from './ExportSettings.module.css'
import type { ExportQuality } from '../../export/types'
import type { ReactNode } from 'react'

interface ExportSettingsProps {
  children?: ReactNode
  formatLabel?: string
  quality?: ExportQuality
  onQualityChange?(value: ExportQuality): void
  outputPath: string
  includeAudio: boolean
  onOutputPathChange(path: string): void
  onBrowse(): void
  onIncludeAudioChange(value: boolean): void
  onStartExport(): void
  startDisabled: boolean
}

export function ExportSettings({
  children,
  formatLabel,
  quality,
  onQualityChange,
  includeAudio,
  onBrowse,
  onIncludeAudioChange,
  onOutputPathChange,
  onStartExport,
  outputPath,
  startDisabled,
}: ExportSettingsProps) {
  return (
    <div className={styles.content}>
      {formatLabel && <p className={styles.formatSummary}>{formatLabel}</p>}
      <section className={styles.section}>
        <h3 className={styles.sectionLabel}>Output Destination</h3>
        <div className={styles.pathRow}>
          <input
            aria-label="Output file"
            className={styles.pathInput}
            onChange={(event) => onOutputPathChange(event.target.value)}
            spellCheck={false}
            type="text"
            value={outputPath}
          />
          <button
            className={styles.browseButton}
            onClick={onBrowse}
            type="button"
          >
            Browse
          </button>
        </div>
      </section>

      {children}
      {onQualityChange && <label className={styles.switchRow}>
        <span className={styles.switchLabel}>Quality</span>
        <select className={styles.pathInput} value={quality} onChange={(event) => onQualityChange(event.target.value as ExportQuality)}>
          <option value="standard">Standard · Smaller file</option>
          <option value="high">High · Recommended</option>
          <option value="maximum">Maximum · Larger file</option>
        </select>
      </label>}

      <label className={styles.switchRow}>
        <span className={styles.switchLabel}>Include Audio</span>
        <span className={styles.switchControl}>
          <input
            checked={includeAudio}
            className={styles.switchInput}
            onChange={(event) => onIncludeAudioChange(event.target.checked)}
            type="checkbox"
          />
          <span className={styles.switchTrack} />
          <span className={styles.switchThumb} />
        </span>
      </label>

      <button
        className={styles.startButton}
        disabled={startDisabled}
        onClick={onStartExport}
        type="button"
      >
        <AppIcon className={styles.startIcon} icon={Download} size={18} />
        <span>Start Export</span>
      </button>
    </div>
  )
}

import { Download } from 'lucide-react'

import { AppIcon } from '../AppIcon/AppIcon'
