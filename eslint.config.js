import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default [
  { ignores: ['dist'] },
  js.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    // Capitalised names are components, which core ESLint does not see used in JSX.
    rules: { 'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }] },
  },
  { files: ['src/**/*.jsx'], plugins: { 'react-refresh': reactRefresh }, rules: { 'react-refresh/only-export-components': ['error', { allowConstantExport: true, allowExportNames: ['stepsPerSecond', 'MAX_STEP_LIMIT'] }] } },
  { files: ['*.config.js', 'test/**'], languageOptions: { globals: globals.node } },
];
