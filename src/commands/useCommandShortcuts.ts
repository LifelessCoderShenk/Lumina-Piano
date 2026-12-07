import { useEffect } from 'react'

import { getAppState, useAppStore } from '../store/store'
import { clipboard } from './index'
import { commandHistory } from './index'
import { DeleteNotesCommand } from './DeleteNotesCommand'

export function useCommandShortcuts() {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (getAppState().appMode === 'createRecord' && getAppState().recordModeView === 'transcription') {
        return
      }
      if (isEditableTarget(event.target)) {
        return
      }
      const modifier = event.ctrlKey || event.metaKey
      const key = event.key.toLowerCase()

      if (modifier && (key === 'y' || (event.shiftKey && key === 'z'))) {
        event.preventDefault()
        commandHistory.redo()
        return
      }

      if (modifier && key === 'z') {
        event.preventDefault()
        commandHistory.undo()
        return
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        const selectedNoteIds = [...getAppState().selectedNoteIds]
        if (selectedNoteIds.length > 0) {
          event.preventDefault()
          commandHistory.execute(new DeleteNotesCommand(selectedNoteIds))
        }
        return
      }

      if (modifier && key === 'c') {
        event.preventDefault()
        clipboard.copy([...getAppState().selectedNoteIds])
        return
      }

      if (modifier && key === 'v') {
        event.preventDefault()
        const command = clipboard.paste(getAppState().currentTick)
        if (command != null) {
          commandHistory.execute(command)
        }
        return
      }

      if (modifier && key === 'a') {
        event.preventDefault()
        const projectData = getAppState().projectData
        if (projectData != null) {
          const allIds = projectData.tracks.flatMap((track) => track.notes.map((note) => note.id))
          useAppStore.getState().selectNotes(allIds)
        }
      }
    }

    window.addEventListener('keydown', handler)
    return () => {
      window.removeEventListener('keydown', handler)
    }
  }, [])
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  return target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA' || target.isContentEditable
}
