import React, { useState } from 'react'

import { useAppStore } from '../../store/store'
import {
  applyVisualStyle,
  BUILT_IN_VISUAL_STYLE_PRESETS,
  captureVisualStyle,
  createVisualStylePreset,
  loadVisualStylePresets,
  storeVisualStylePresets,
  visualStyleMatches,
  type VisualStyle,
  type VisualStylePreset,
} from '../../store/visualStylePresets'
import styles from './VisualStyleControl.module.css'

export function VisualStyleControl() {
  const styleRevision = useAppStore((state) => JSON.stringify(captureVisualStyle(state)))
  const [presets, setPresets] = useState<VisualStylePreset[]>(() => loadVisualStylePresets())
  const [isNaming, setIsNaming] = useState(false)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [deletedPreset, setDeletedPreset] = useState<VisualStylePreset | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [previousLook, setPreviousLook] = useState<{
    style: VisualStyle
    backgroundImage: ReturnType<typeof useAppStore.getState>['backgroundImage']
  } | null>(null)
  const currentStyle = JSON.parse(styleRevision) as VisualStyle
  const availablePresets = [...BUILT_IN_VISUAL_STYLE_PRESETS, ...presets]
  const matchingPresets = availablePresets.filter((preset) => visualStyleMatches(preset.style, currentStyle))
  const activeId = (matchingPresets.find((preset) => preset.id === selectedId)
    ?? matchingPresets.find((preset) => presets.some(({ id }) => id === preset.id))
    ?? matchingPresets[0])?.id ?? ''
  const canDeleteActiveStyle = presets.some(({ id }) => id === activeId)
  const selectedPreset = presets.find(({ id }) => id === (selectedId ?? activeId))
  const canUpdate = selectedPreset != null && !visualStyleMatches(selectedPreset.style, currentStyle)

  const persist = (nextPresets: VisualStylePreset[]) => {
    storeVisualStylePresets(nextPresets)
    setPresets(nextPresets)
  }

  const save = () => {
    try {
      const preset = createVisualStylePreset(name, useAppStore.getState())
      if (renamingId) persist(presets.map((entry) => entry.id === renamingId ? { ...entry, name: preset.name } : entry))
      else persist([...presets, preset])
      setSelectedId(renamingId ?? preset.id)
      setRenamingId(null)
      setName(''); setIsNaming(false); setError(null)
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not save style.')
    }
  }

  return (
    <section className={styles.control} aria-label="Saved visual styles">
      <div className={styles.row}>
        <label className={styles.selectLabel}>
          <span>Style</span>
          <select
            aria-label="Visual style"
            value={activeId}
            onChange={(event) => {
              const preset = availablePresets.find(({ id }) => id === event.target.value)
              if (preset != null) {
                const state = useAppStore.getState()
                setPreviousLook({ style: captureVisualStyle(state), backgroundImage: state.backgroundImage })
                setSelectedId(preset.id)
                state.batchUpdate((draft) => applyVisualStyle(draft, preset.style))
                setError(null)
              }
            }}
          >
            <option value="">Custom</option>
            <optgroup label="Starter looks">
              {BUILT_IN_VISUAL_STYLE_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>{preset.name}</option>
              ))}
            </optgroup>
            {presets.length > 0 ? (
              <optgroup label="Saved styles">
                {presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
              </optgroup>
            ) : null}
          </select>
        </label>
        <button type="button" className={styles.actionButton} onClick={() => { setRenamingId(null); setName(''); setIsNaming(true); setError(null) }}>Save style</button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Delete selected style"
          disabled={!canDeleteActiveStyle}
          onClick={() => {
            try {
              const removed = presets.find(({ id }) => id === activeId)
              persist(presets.filter(({ id }) => id !== activeId))
              setDeletedPreset(removed ?? null)
              setSelectedId(null)
              setIsNaming(false)
              setError(null)
            } catch { setError('Could not delete style.') }
          }}
        >×</button>
      </div>
      {selectedPreset || previousLook || deletedPreset ? <div className={styles.actions}>
        {selectedPreset && <button type="button" className={styles.actionButton} onClick={() => {
          setRenamingId(selectedPreset.id); setName(selectedPreset.name); setIsNaming(true); setError(null)
        }}>Rename style</button>}
        {deletedPreset && <button type="button" className={styles.actionButton} onClick={() => {
          try { persist([...presets, deletedPreset]); setDeletedPreset(null); setError(null) }
          catch { setError('Could not restore style.') }
        }}>Undo delete</button>}
        {canUpdate && selectedPreset ? <button type="button" className={styles.actionButton}
          onClick={() => {
            try {
              persist(presets.map((preset) => preset.id === selectedPreset.id
                ? { ...preset, style: captureVisualStyle(useAppStore.getState()) } : preset))
              setError(null)
            } catch { setError('Could not update style. Your saved style is unchanged.') }
          }}>Update {selectedPreset.name}</button> : null}
        {previousLook ? <button type="button" className={styles.actionButton} onClick={() => {
          useAppStore.getState().batchUpdate((state) => {
            applyVisualStyle(state, previousLook.style)
            state.backgroundImage = previousLook.backgroundImage
          })
          setPreviousLook(null)
          setSelectedId(null)
          setError(null)
        }}>Undo style</button> : null}
      </div> : null}
      {isNaming ? (
        <form className={styles.nameRow} onSubmit={(event) => { event.preventDefault(); save() }}>
          <input autoFocus aria-label="Style name" maxLength={40} placeholder="Style name" value={name} onChange={(event) => setName(event.target.value)} />
          <button type="submit">Save</button>
          <button type="button" onClick={() => { setIsNaming(false); setError(null) }}>Cancel</button>
        </form>
      ) : null}
      {error != null ? <p className={styles.error} role="alert">{error}</p> : null}
    </section>
  )
}
