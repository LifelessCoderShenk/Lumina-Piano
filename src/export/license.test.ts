import { afterEach, expect, it, vi } from 'vitest'
import { requiresTrialWatermark } from './trialWatermark'

afterEach(() => vi.unstubAllGlobals())
it('watermarks browser previews and guests', async () => {
  vi.stubGlobal('electronAPI', undefined)
  expect(await requiresTrialWatermark()).toBe(true)
  vi.stubGlobal('electronAPI', { account: { status: async () => ({ email: null }) } })
  expect(await requiresTrialWatermark()).toBe(true)
})
it('removes the watermark for any signed-in account and restores it on sign-out', async () => {
  const status = vi.fn().mockResolvedValueOnce({ email: 'pianist@example.com', plan: 'trial' }).mockResolvedValueOnce({ email: null })
  vi.stubGlobal('electronAPI', { account: { status } })
  expect(await requiresTrialWatermark()).toBe(false)
  expect(await requiresTrialWatermark()).toBe(true)
  expect(status).toHaveBeenCalledTimes(2)
})
it('does not silently watermark a signed-in export when verification is unavailable', async () => {
  vi.stubGlobal('electronAPI', { account: { status: async () => { throw new Error('Offline') } } })
  await expect(requiresTrialWatermark()).rejects.toThrow('Connect and retry')
})
