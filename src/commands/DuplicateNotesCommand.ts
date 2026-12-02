import { resolveNoteTargets, type Command } from './Command'
import { PasteNotesCommand } from './PasteNotesCommand'
import { CommandError } from './errors'
import { useAppStore } from '../store/store'

/** Repeat a phrase after its played duration, rounded up to the edit grid. */
export class DuplicateNotesCommand implements Command {
  readonly description: string
  private readonly paste: PasteNotesCommand
  private readonly originalIds: string[]

  constructor(noteIds: string[], gridTicks: number) {
    if (!Number.isFinite(gridTicks) || gridTicks <= 0) {
      throw new CommandError('Duplicate grid must be greater than zero.', 'EMPTY_COMMAND')
    }
    const resolved = resolveNoteTargets(noteIds)
    this.originalIds = resolved.noteIds
    const notes = resolved.noteIds.map((id) => {
      const { note, trackId } = resolved.targetsById.get(id)!
      return { ...note, trackId }
    })
    const start = Math.min(...notes.map((note) => note.startTick))
    const end = Math.max(...notes.map((note) => note.endTick))
    const length = Math.max(gridTicks, Math.ceil((end - start) / gridTicks) * gridTicks)
    this.paste = new PasteNotesCommand(notes, Math.round(start + length))
    this.description = `Duplicate ${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`
  }

  execute(): void { this.paste.execute() }
  undo(): void {
    this.paste.undo()
    useAppStore.getState().selectNotes(this.originalIds)
  }
  redo(): void { this.paste.redo() }
}
