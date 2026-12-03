// ESLint configuration (flat config) with the official Next.js rules:
// Next.js, React, React Hooks, accessibility (jsx-a11y) and import rules.
// Run: npm run lint   (fails on any error or warning: --max-warnings=0)
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

export default defineConfig([
  ...nextVitals,

  // Generated output and dependencies are never linted.
  globalIgnores([
    '.next/**',
    'out/**',
    'node_modules/**',
    'jamstack/dist/**',
    'storybook-static/**',
    'coverage/**',
  ]),
]);
