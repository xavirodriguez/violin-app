import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

const DOM_TESTS = [
  '**/*.test.tsx',
  'hooks/**/*.test.ts',
  'stores/**/*.test.ts',
  'lib/persistence/migrator.test.ts',
  'lib/infrastructure/audio-manager.test.ts',
  '__tests__/achievement-system.test.ts',
  '__tests__/analytics-streak.test.ts',
  '__tests__/bug-fixes.test.ts',
  '__tests__/metronome.test.ts',
  '__tests__/new-features.test.ts',
  '__tests__/storage-monitor.test.ts',
  '__tests__/task-09.test.ts',
]

const ISOLATED_NODE_TESTS = [
  'lib/observability/pitch-debug.test.ts',
  '__tests__/practice-integration.test.ts',
  '__tests__/task-03.test.ts',
  '__tests__/task-05.test.ts',
  '__tests__/task-14.test.ts',
]

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    globals: true,
    pool: 'threads',
    testTimeout: 15000,
    setupFiles: ['./vitest.setup.ts'],
    exclude: ['node_modules', 'e2e/**', '.next/**'],
    projects: [
      {
        extends: true,
        test: {
          name: 'node-fast',
          environment: 'node',
          isolate: false,
          include: ['lib/**/*.test.ts', '__tests__/**/*.test.ts'],
          exclude: ['node_modules', 'e2e/**', '.next/**', ...DOM_TESTS, ...ISOLATED_NODE_TESTS],
        },
      },
      {
        extends: true,
        test: {
          name: 'node-isolated',
          environment: 'node',
          isolate: true,
          include: ISOLATED_NODE_TESTS,
          exclude: ['node_modules', 'e2e/**', '.next/**'],
        },
      },
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          isolate: true,
          include: DOM_TESTS,
          exclude: ['node_modules', 'e2e/**', '.next/**'],
        },
      },
    ],
  },
})
