import { defineConfig, globalIgnores } from 'eslint/config'
import hooks from 'eslint-plugin-react-hooks'
import js from '@eslint/js'
import ts from 'typescript-eslint'

function restrictImports(...folders) {
  return {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            regex: `(?:^|/)(?:${folders.join('|')})(?:/|$)`,
            message: 'Keep cross-platform contracts and rules in shared/.',
          },
        ],
      },
    ],
  }
}

export default defineConfig(
  globalIgnores(['dist/**', 'data/**', 'playwright-report/**', 'test-results/**']),
  js.configs.recommended,
  {
    rules: {
      eqeqeq: 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'no-debugger': 'error',
      'no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
      'no-implicit-coercion': 'error',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [ts.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/restrict-plus-operands': ['error', { allowNumberAndString: true }],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    },
  },
  {
    files: ['client/**/*.{ts,tsx}'],
    extends: [hooks.configs.flat.recommended],
    rules: { ...restrictImports('server', 'test'), 'react-hooks/exhaustive-deps': 'error' },
  },
  { files: ['server/**/*.ts'], rules: restrictImports('client', 'test') },
  { files: ['shared/**/*.ts'], rules: restrictImports('client', 'server', 'test') },
)
