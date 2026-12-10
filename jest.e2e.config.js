module.exports = {
  testEnvironment: 'node',
  testRunner: 'jest-circus/runner',
  testMatch: ['**/e2e/**/*.test.ts'],
  maxWorkers: 1,
  verbose: true,
  setupFilesAfterEnv: ['<rootDir>/e2e/setup.ts'],
  testTimeout: 120000,
  globals: {
    __DEV__: true,
  },
};