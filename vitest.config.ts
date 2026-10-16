import { defineConfig } from 'vitest/config';

// Rules and roll-up tests run in Node against the running emulators (`npm run emulators`).
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    passWithNoTests: true,
  },
});
