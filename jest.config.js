const expoPreset = require('jest-expo/jest-preset');

module.exports = {
  preset: 'jest-expo',
  setupFiles: ['./jest.setup.js'],
  // Os testes e2e são do Detox (jest.e2e.config.js) e exigem emulador
  testPathIgnorePatterns: ['/node_modules/', '/e2e/', '/android/', '/ios/'],
  transformIgnorePatterns: expoPreset.transformIgnorePatterns,
};