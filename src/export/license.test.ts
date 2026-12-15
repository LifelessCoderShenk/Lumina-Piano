import { afterEach, expect, it, vi } from 'vitest'
import { requiresTrialWatermark } from './trialWatermark'

afterEach(() => vi.unstubAllGlobals())
it('watermarks browser previews and older account bridges', async () => {
  vi.stubGlobal('electronAPI', undefined)
  expect(await requiresTrialWatermark()).toBe(true)
  vi.stubGlobal('electronAPI', { account: { status: async () => ({ email: 'test@example.com' }) } })
  expect(await requiresTrialWatermark()).toBe(true)
})
it('checks the main-process license afresh for every job, including a revocation', async () => {
  const status = vi.fn().mockResolvedValueOnce({ plan: 'lifetime' }).mockResolvedValueOnce({ plan: 'trial' })
  vi.stubGlobal('electronAPI', { account: { status } })
  expect(await requiresTrialWatermark()).toBe(false)
  expect(await requiresTrialWatermark()).toBe(true)
  expect(status).toHaveBeenCalledTimes(2)
})
it('does not silently watermark a licensed export when verification is unavailable', async () => {
  vi.stubGlobal('electronAPI', { account: { status: async () => { throw new Error('Offline') } } })
  await expect(requiresTrialWatermark()).rejects.toThrow('Connect and retry')
})
