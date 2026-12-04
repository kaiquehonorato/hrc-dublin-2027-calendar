import { defineConfig, devices } from '@playwright/test'

// Set PW_CHROMIUM_PATH to use a preinstalled browser binary (see README).
const chromiumPath = process.env.PW_CHROMIUM_PATH

export default defineConfig({
  testDir: 'e2e',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'off',
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173',
    port: 4173,
    reuseExistingServer: !process.env.CI,
    // Blank Supabase settings, whatever .env.local holds: the tests use the sample data and never the shared database.
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_TEAM_EMAIL: '' },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: chromiumPath ? { executablePath: chromiumPath } : {},
      },
    },
  ],
})
