// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(), signOut: vi.fn(), createClient: vi.fn(), from: vi.fn(), single: vi.fn(),
  encryption: vi.fn(), encrypt: vi.fn(), decrypt: vi.fn(), write: vi.fn(),
}))
vi.mock('electron', () => ({
  app: { getPath: () => 'test-user-data' },
  safeStorage: { isAsyncEncryptionAvailable: mocks.encryption, encryptStringAsync: mocks.encrypt, decryptStringAsync: mocks.decrypt },
  shell: { openExternal: vi.fn() },
}))
vi.mock('./atomicWrite', () => ({ atomicWrite: mocks.write }))
vi.mock('node:fs/promises', () => ({ mkdir: vi.fn(), readFile: vi.fn(), rm: vi.fn() }))
vi.mock('@supabase/supabase-js', () => ({ createClient: mocks.createClient }))

beforeEach(() => {
  vi.resetModules()
  vi.resetAllMocks()
  mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ single: mocks.single }) }) })
  mocks.single.mockResolvedValue({ data: { plan: 'trial' }, error: null })
  mocks.createClient.mockReturnValue({ auth: { getUser: mocks.getUser, signOut: mocks.signOut }, from: mocks.from })
})

it('returns only the verified email, never session tokens or metadata', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: { email: 'tester@example.com', user_metadata: { plan: 'lifetime' } } }, error: null })
  const { desktopAccount } = await import('./accounts')
  expect(await desktopAccount()).toEqual({ email: 'tester@example.com', plan: 'trial' })
})

it('does not trust a user record when server verification fails', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: { email: 'tester@example.com' } }, error: new Error('Invalid token') })
  const { desktopAccount } = await import('./accounts')
  await expect(desktopAccount()).rejects.toThrow('Could not verify your account')
})

it('refuses to begin sign-in when secure OS storage is unavailable', async () => {
  mocks.encryption.mockResolvedValue(false)
  const { desktopSignIn } = await import('./accounts')
  await expect(desktopSignIn()).rejects.toThrow('Secure account storage is unavailable')
  expect(mocks.createClient).not.toHaveBeenCalled()
})

it('returns signed out when no saved session exists', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: null }, error: { name: 'AuthSessionMissingError' } })
  const { desktopAccount } = await import('./accounts')
  expect(await desktopAccount()).toEqual({ email: null, plan: 'trial' })
})

it('signs out locally without revoking the website session', async () => {
  mocks.signOut.mockResolvedValue({ error: null })
  const { desktopSignOut } = await import('./accounts')
  expect(await desktopSignOut()).toEqual({ email: null, plan: 'trial' })
  expect(mocks.signOut).toHaveBeenCalledWith({ scope: 'local' })
})

it('reports sign-out failure instead of claiming the session was cleared', async () => {
  mocks.signOut.mockResolvedValue({ error: new Error('Storage unavailable') })
  const { desktopSignOut } = await import('./accounts')
  await expect(desktopSignOut()).rejects.toThrow('Could not sign out')
})

it('reports an offline account check without accepting an unverified identity', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: null }, error: { name: 'AuthRetryableFetchError' } })
  const { desktopAccount } = await import('./accounts')
  await expect(desktopAccount()).rejects.toThrow('Check your connection')
})

it('grants lifetime only from the protected entitlement table', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'verified-user', email: 'tester@example.com' } }, error: null })
  mocks.single.mockResolvedValue({ data: { plan: 'lifetime' }, error: null })
  const { desktopAccount } = await import('./accounts')
  expect(await desktopAccount()).toEqual({ email: 'tester@example.com', plan: 'lifetime' })
  expect(mocks.from).toHaveBeenCalledWith('account_entitlements')
})

it('does not claim a license when its database read fails', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'verified-user' } }, error: null })
  mocks.single.mockResolvedValue({ data: { plan: 'lifetime' }, error: new Error('Unavailable') })
  const { desktopAccount } = await import('./accounts')
  await expect(desktopAccount()).rejects.toThrow('Could not verify your license')
})
