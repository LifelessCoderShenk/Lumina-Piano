import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { resetStore } from '../../store/store'

const handlers = vi.hoisted(() => ({ complete: null as null | ((path: string) => void) }))
vi.mock('../../export/ExportEngine', () => ({ exportEngine: {
  export: vi.fn(), onProgress: vi.fn(), onError: vi.fn(), cancel: vi.fn(),
  onComplete: (callback: typeof handlers.complete) => { handlers.complete = callback },
} }))
import { useExportState } from './useExportState'

afterEach(() => { cleanup(); resetStore(); vi.unstubAllGlobals() })

it('keeps the completed export when opening fails, and clears the warning after retry', async () => {
  const openPath = vi.fn().mockRejectedValueOnce(new Error('No associated player')).mockResolvedValueOnce(undefined)
  vi.stubGlobal('electronAPI', { shell: { openPath } })
  const { result } = renderHook(() => useExportState())
  act(() => handlers.complete?.('C:/Videos/performance.mp4'))
  await act(() => result.current.openFile())
  expect(result.current.state.phase).toBe('complete')
  expect(result.current.state.completedFilePath).toBe('C:/Videos/performance.mp4')
  expect(result.current.state.errorMessage).toContain('Could not open')
  await act(() => result.current.openFile())
  expect(result.current.state.errorMessage).toBeNull()
  expect(openPath).toHaveBeenCalledWith('C:/Videos/performance.mp4')
})

it('does not attach a late file-opening error to a dismissed export', async () => {
  let reject!: (error: Error) => void
  vi.stubGlobal('electronAPI', { shell: { openPath: () => new Promise<void>((_resolve, fail) => { reject = fail }) } })
  const { result } = renderHook(() => useExportState())
  act(() => handlers.complete?.('C:/Videos/performance.mp4'))
  let opening!: Promise<void>
  act(() => { opening = result.current.openFile() })
  act(() => result.current.resetTransientState())
  await act(async () => { reject(new Error('Late error')); await opening })
  expect(result.current.state.phase).toBe('idle')
  expect(result.current.state.errorMessage).toBeNull()
})

it('exports queued clips before the current cut and opens only the final result', async () => {
  const { exportEngine } = await import('../../export/ExportEngine')
  const paths: string[] = []
  vi.mocked(exportEngine.export).mockImplementation(async job => {
    paths.push(job.outputPath)
    handlers.complete?.(job.outputPath)
  })
  const { result } = renderHook(() => useExportState())
  act(() => result.current.setOutputPath('second.mp4'))
  const finished = vi.fn()
  await act(() => result.current.startExport([{ outputPath: 'first.mp4', includeAudio: true }], undefined, finished))
  expect(paths).toEqual(['first.mp4', 'second.mp4'])
  expect(finished).toHaveBeenCalledTimes(1)
  expect(result.current.state.completedFilePath).toBe('second.mp4')
})
