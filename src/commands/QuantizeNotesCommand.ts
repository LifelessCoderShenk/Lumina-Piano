import type { Note } from '../midi/types'
import {
  type Command,
  cloneNote,
  commitProjectData,
  createUpdatedProjectData,
  requireProjectData,
  resolveNoteTargets,
} from './Command'
import { CommandError } from './errors'

export class QuantizeNotesCommand implements Command {
  readonly description: string

  private readonly noteIds: string[]
  private readonly beforeNotesById: Map<string, Note>
  private readonly afterNotesById: Map<string, Note>

  constructor(
    noteIds: string[],
    gridTicks: number,
    strength = 100,
  ) {
    if (!Number.isFinite(gridTicks) || gridTicks <= 0) {
      throw new CommandError('Quantize grid must be greater than zero.', 'EMPTY_COMMAND', {
        gridTicks,
      })
    }
    if (!Number.isFinite(strength) || strength <= 0 || strength > 100) {
      throw new CommandError('Quantize strength must be between 1 and 100.', 'EMPTY_COMMAND', { strength })
    }

    const resolved = resolveNoteTargets(noteIds)

    this.noteIds = resolved.noteIds
    this.description = `Quantize ${this.noteIds.length} ${this.noteIds.length === 1 ? 'note' : 'notes'}`
    this.beforeNotesById = new Map<string, Note>()
    this.afterNotesById = new Map<string, Note>()

    for (const noteId of this.noteIds) {
      const target = resolved.targetsById.get(noteId)!
      const originalNote = cloneNote(target.note)
      const gridStartTick = Math.round(target.note.startTick / gridTicks) * gridTicks
      const quantizedStartTick = target.note.startTick + Math.round((gridStartTick - target.note.startTick) * strength / 100)
      const deltaTicks = quantizedStartTick - target.note.startTick

      this.beforeNotesById.set(noteId, originalNote)
      this.afterNotesById.set(noteId, {
        ...cloneNote(target.note),
        endTick: target.note.endTick + deltaTicks,
        startTick: quantizedStartTick,
        visualEndTick: target.note.visualEndTick + deltaTicks,
        ...(target.note.sustainEndTick == null ? {} : { sustainEndTick: target.note.sustainEndTick + deltaTicks }),
      })
    }
  }

  execute(): void {
    this.apply(this.afterNotesById)
  }

  undo(): void {
    this.apply(this.beforeNotesById)
  }

  redo(): void {
    this.execute()
  }

  private apply(replacedNotesById: Map<string, Note>): void {
    const updatedProjectData = createUpdatedProjectData(requireProjectData(), {
      replacedNotesById,
    })

    commitProjectData(updatedProjectData, this.noteIds)
  }
}
