import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllEnvs()
  window.localStorage.clear()
  window.sessionStorage.clear()
  // Un test qui ouvre le lien reçu par e-mail change l'URL réelle, que le
  // client Supabase relit au démarrage du test suivant.
  window.history.replaceState(null, '', '/')
})
