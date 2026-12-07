import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { commandHistory, clipboard } from './index'
import { useCommandShortcuts } from './useCommandShortcuts'
import { resetStore } from '../store/store'

function Surface() {
  useCommandShortcuts()
  return <select aria-label="Grid"><option>1/16</option></select>
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); resetStore(); clipboard.clear() })

it('ignores shortcuts already handled by the editor', () => {
  const undo = vi.spyOn(commandHistory, 'undo')
  render(<Surface />)
  const event = new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true })
  event.preventDefault()
  window.dispatchEvent(event)
  expect(undo).not.toHaveBeenCalled()
})

it('supports Command undo and redo while leaving dropdown shortcuts alone', () => {
  const undo = vi.spyOn(commandHistory, 'undo')
  const redo = vi.spyOn(commandHistory, 'redo')
  const view = render(<Surface />)
  fireEvent.keyDown(window, { key: 'z', metaKey: true })
  fireEvent.keyDown(window, { key: 'Z', metaKey: true, shiftKey: true })
  expect(undo).toHaveBeenCalledTimes(1)
  expect(redo).toHaveBeenCalledTimes(1)
  fireEvent.keyDown(view.getByRole('combobox'), { key: 'z', metaKey: true })
  expect(undo).toHaveBeenCalledTimes(1)
})
