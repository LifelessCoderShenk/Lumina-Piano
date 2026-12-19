import { useAppStore } from '../../store/store'
import type { VisualizerSettings } from '../../store/types'
import { PortraitGuide } from './PortraitGuide'
import type { ExportSettings } from '../../export/types'
import styles from './ExportSettings.module.css'

export function ExportFormatControl({ range, includeAudio }: { range?: ExportSettings['range']; includeAudio: boolean }) {
  const settings = useAppStore((state) => state.visualizerSettings)
  const update = useAppStore((state) => state.setVisualizerSettings)
  return <details className={styles.section}>
    <summary>Video format</summary>
    <label className={styles.switchRow}>Resolution
      <select className={styles.pathInput} value={settings.resolution} onChange={(event) => update({ resolution: event.target.value as VisualizerSettings['resolution'] })}>
        <option value="720p">720p</option><option value="1080p">1080p</option><option value="4K">4K</option>
      </select>
    </label>
    <label className={styles.switchRow}>Frame rate
      <select className={styles.pathInput} value={settings.framerate} onChange={(event) => update({ framerate: Number(event.target.value) as 30 | 60 })}>
        <option value="30">30 fps</option><option value="60">60 fps</option>
      </select>
    </label>
    <label className={styles.switchRow}>Layout
      <select className={styles.pathInput} value={settings.aspectRatio} onChange={(event) => update({ aspectRatio: event.target.value as VisualizerSettings['aspectRatio'] })}>
        <option value="fit">Fit</option><option value="16:9">Landscape · 16:9</option><option value="9:16">Portrait · 9:16</option><option value="1:1">Square · 1:1</option><option value="4:3">Classic · 4:3</option>
      </select>
    </label>
    <label className={styles.switchRow}>Angled falling notes
      <input type="checkbox" checked={!!settings.angledNotes} onChange={event => update({ angledNotes: event.target.checked })} />
    </label>
    <label className={styles.switchRow}>Include sheet music
      <input type="checkbox" checked={!!settings.exportScore} onChange={event => update({ exportScore: event.target.checked })} />
    </label>
    {settings.aspectRatio === '9:16' && <label className={styles.switchRow}>Fit played keys
      <input type="checkbox" checked={!!settings.fitPlayedKeys} onChange={event => update({ fitPlayedKeys: event.target.checked })} />
    </label>}
    {settings.aspectRatio === '9:16' && settings.fitPlayedKeys && <PortraitGuide range={range} />}
    {includeAudio && <>
    <label className={styles.switchRow}>Piano room sound
      <input type="checkbox" checked={!!settings.pianoRoom} onChange={event => update({ pianoRoom: event.target.checked })} />
    </label>
    {settings.pianoRoom && <label className={styles.switchRow}>
      Room mix
      <input type="range" min="0" max="100" value={settings.pianoRoomAmount ?? 35}
        onChange={event => update({ pianoRoomAmount: Number(event.target.value) })} />
      <output>{settings.pianoRoomAmount ?? 35}%</output>
    </label>}
    {settings.pianoRoom && !range && <p className={styles.formatSummary}>Includes 1.5 seconds for the final chord to fade.</p>}
    </>}
  </details>
}
