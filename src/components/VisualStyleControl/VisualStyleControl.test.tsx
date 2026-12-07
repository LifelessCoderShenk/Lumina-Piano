import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { resetStore, useAppStore } from '../../store/store'
import { VisualStyleControl } from './VisualStyleControl'

describe('VisualStyleControl', () => {
  beforeEach(() => { resetStore(); window.localStorage.clear() })
  afterEach(() => { cleanup(); window.localStorage.clear(); resetStore() })

  it('saves the current look and reapplies it after visual changes', () => {
    useAppStore.setState({ backgroundColor: '#123456', noteStyle: 'saber' })
    render(<VisualStyleControl />)
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Style name' }), { target: { value: 'Concert Blue' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect((screen.getByRole('combobox', { name: 'Visual style' }) as HTMLSelectElement).value).not.toBe('')
    useAppStore.setState({ backgroundColor: '#000000', noteStyle: 'solid' })
    fireEvent.change(screen.getByRole('combobox', { name: 'Visual style' }), {
      target: { value: JSON.parse(window.localStorage.getItem('lumina.visual-style-presets.v1')!)[0].id },
    })
    expect(useAppStore.getState()).toMatchObject({ backgroundColor: '#123456', noteStyle: 'saber' })
  })

  it('keeps naming hidden until requested', () => {
    render(<VisualStyleControl />)
    expect(screen.queryByRole('textbox', { name: 'Style name' })).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Visual style' })).toBeTruthy()
  })

  it('keeps a saved copy of a starter look selectable and deletable', () => {
    render(<VisualStyleControl />)
    fireEvent.change(screen.getByRole('combobox', { name: 'Visual style' }), { target: { value: 'builtin-concert-gem' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Style name' }), { target: { value: 'My gem' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    const saved = JSON.parse(localStorage.getItem('lumina.visual-style-presets.v1')!)[0]
    expect((screen.getByRole('combobox', { name: 'Visual style' }) as HTMLSelectElement).value).toBe(saved.id)
    expect((screen.getByRole('button', { name: 'Delete selected style' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('renames a saved look without capturing unsaved tweaks and restores a deleted look', () => {
    useAppStore.setState({ noteGlow: 72 })
    render(<VisualStyleControl />)
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Style name' }), { target: { value: 'Original' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    act(() => useAppStore.setState({ noteGlow: 90 }))
    fireEvent.click(screen.getByRole('button', { name: 'Rename style' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Style name' }), { target: { value: 'Concert' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    const saved = JSON.parse(localStorage.getItem('lumina.visual-style-presets.v1')!)[0]
    expect(saved.name).toBe('Concert')
    expect(saved.style.appearance.noteGlow).toBe(72)
    fireEvent.change(screen.getByRole('combobox', { name: 'Visual style' }), { target: { value: saved.id } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete selected style' }))
    expect(JSON.parse(localStorage.getItem('lumina.visual-style-presets.v1')!)).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Undo delete' }))
    expect(JSON.parse(localStorage.getItem('lumina.visual-style-presets.v1')!)).toEqual([saved])
  })

  it('updates a saved style without creating a duplicate', () => {
    render(<VisualStyleControl />)
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Style name' }), { target: { value: 'My concert' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    const original = JSON.parse(localStorage.getItem('lumina.visual-style-presets.v1')!)[0]
    act(() => useAppStore.setState({ noteGlow: 135 }))
    fireEvent.click(screen.getByRole('button', { name: 'Update My concert' }))
    const saved = JSON.parse(localStorage.getItem('lumina.visual-style-presets.v1')!)
    expect(saved).toHaveLength(1)
    expect(saved[0].id).toBe(original.id)
    expect(saved[0].style.appearance.noteGlow).toBe(135)
    expect(screen.queryByRole('button', { name: 'Update My concert' })).toBeNull()
  })

  it('undoes an audition including its previous background image', () => {
    useAppStore.setState({ backgroundColor: '#123456', backgroundImage: 'data:image/png;base64,test', noteGlow: 72 })
    render(<VisualStyleControl />)
    fireEvent.change(screen.getByRole('combobox', { name: 'Visual style' }), { target: { value: 'builtin-concert-gem' } })
    expect(useAppStore.getState().backgroundImage).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Undo style' }))
    expect(useAppStore.getState()).toMatchObject({ backgroundColor: '#123456', backgroundImage: 'data:image/png;base64,test', noteGlow: 72 })
    expect(screen.queryByRole('button', { name: 'Undo style' })).toBeNull()
    expect(localStorage.getItem('lumina.visual-style-presets.v1')).toBeNull()
  })

  it('applies curated starter looks without storing them as user presets', () => {
    render(<VisualStyleControl />)

    expect(screen.getByRole('option', { name: 'Clean Studio' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Concert Gem' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Aurora Glass' })).toBeTruthy()

    fireEvent.change(screen.getByRole('combobox', { name: 'Visual style' }), {
      target: { value: 'builtin-concert-gem' },
    })

    expect(useAppStore.getState()).toMatchObject({
      backgroundStyle: 'stage',
      keyboardSaber: true,
      noteGlow: 125,
      noteStyle: 'gem',
      particleSettings: expect.objectContaining({ style: 'ray' }),
    })
    expect(window.localStorage.getItem('lumina.visual-style-presets.v1')).toBeNull()
    expect((screen.getByRole('button', { name: 'Delete selected style' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
