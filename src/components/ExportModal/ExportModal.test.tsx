import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { resetStore, useAppStore } from '../../store/store'
import { ExportModal } from './ExportModal'

describe('ExportModal', () => {
  beforeEach(() => {
    resetStore()
  })

  afterEach(() => {
    cleanup()
    resetStore()
  })

  it('defaults to high quality and lets the user choose maximum', () => {
    render(<ExportModal isOpen onClose={() => undefined} />)
    const quality = screen.getByRole('combobox', { name: 'Quality' }) as HTMLSelectElement
    expect(quality.value).toBe('high')
    fireEvent.change(quality, { target: { value: 'maximum' } })
    expect(quality.value).toBe('maximum')
  })

  it('keeps advanced format controls collapsed until requested', () => {
    useAppStore.getState().setVisualizerSettings({
      framerate: 30,
      resolution: '4K',
    })

    render(<ExportModal isOpen onClose={() => undefined} variant="sheet" />)

    expect(screen.getByText('Output Destination')).toBeTruthy()
    expect(screen.getByText('3840 × 2160 · 30 fps · MP4')).toBeTruthy()
    expect(screen.queryByRole('button', { name: '720p' })).toBeNull()
    expect(screen.queryByRole('button', { name: '1080p' })).toBeNull()
    expect(screen.queryByRole('button', { name: '4K' })).toBeNull()
    expect(screen.queryByRole('button', { name: '30 fps' })).toBeNull()
    expect(screen.queryByRole('button', { name: '60 fps' })).toBeNull()
  })

  it('updates the actual export settings and summary from the format controls', () => {
    render(<ExportModal isOpen onClose={() => undefined} />)
    fireEvent.click(screen.getByText('Video format'))
    fireEvent.change(screen.getByLabelText('Resolution'), { target: { value: '4K' } })
    fireEvent.change(screen.getByLabelText('Layout'), { target: { value: '9:16' } })
    fireEvent.change(screen.getByLabelText('Frame rate'), { target: { value: '60' } })
    expect(useAppStore.getState().visualizerSettings).toEqual({ resolution: '4K', aspectRatio: '9:16', framerate: 60 })
    expect(screen.getByText('2160 × 3840 · 60 fps · MP4')).toBeTruthy()
  })
})
