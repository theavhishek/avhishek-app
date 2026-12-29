import { defineConfig } from 'eslint/config';
import expoConfig from 'eslint-config-expo/flat.js';

export default defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/**',
      'dist-web/**',
      'node_modules/**',
      '.expo/**',
      '.agents/**',
      '.planning/**',
      'android/**',
      'ios/**',
      'src/data/generated/**',
    ],
  },
  {
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['scripts/**/*.mjs', 'docs/website-sync-proposal/**/*.mjs'],
    rules: {
      'no-console': 'off',
    },
  },
]);
