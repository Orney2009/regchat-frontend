import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    // Chaque test monte l'application complète avec ses modules rechargés :
    // sur une machine chargée, le délai par défaut (5 s) fait échouer des
    // tests corrects.
    testTimeout: 15000,
    // Le vrai client Supabase est instancié dans les tests ; seul le réseau
    // (fetch) est simulé. Cette URL ne doit jamais être joignable.
    env: {
      VITE_SUPABASE_URL: 'http://supabase.test',
      VITE_SUPABASE_ANON_KEY: 'test-anon-key',
      VITE_API_BASE_URL: 'http://api.test/api/v1',
      // Vides pour que les tests utilisent les valeurs par défaut du code,
      // quel que soit le .env du poste.
      VITE_CHAT_COUNTRY: '',
      VITE_CHAT_DOMAIN: '',
      VITE_CHAT_THRESHOLD: '',
      VITE_CHAT_TOP_K: '',
    },
  },
})
