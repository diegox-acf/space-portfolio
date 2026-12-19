import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

// Raw design values must come from tokens/ (FR-010, constitution III).
const rawValues = [
  {
    selector: 'Literal[value=/#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?([0-9a-fA-F]{2})?\\b/]',
    message: 'Hex colour: use a token from tokens/ instead.',
  },
  {
    selector: 'TemplateElement[value.raw=/#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?([0-9a-fA-F]{2})?\\b/]',
    message: 'Hex colour: use a token from tokens/ instead.',
  },
  {
    selector: 'Literal[value=/[a-z0-9]-\\[[^\\]]+\\]/]',
    message: 'Tailwind square-bracket value: add a token instead.',
  },
  {
    selector: 'TemplateElement[value.raw=/[a-z0-9]-\\[[^\\]]+\\]/]',
    message: 'Tailwind square-bracket value: add a token instead.',
  },
  {
    selector: 'Literal[value=/\\b\\d+(\\.\\d+)?ms\\b|cubic-bezier/]',
    message: 'Raw duration or easing: use a motion token instead.',
  },
  {
    selector: 'TemplateElement[value.raw=/\\b\\d+(\\.\\d+)?ms\\b|cubic-bezier/]',
    message: 'Raw duration or easing: use a motion token instead.',
  },
]

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // A leading underscore marks a value left out on purpose, e.g. `const { title: _title, ...rest }`.
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { varsIgnorePattern: '^_', argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  {
    files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}', 'content/**/*.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...rawValues],
      // No style attributes: the page policy blocks inline styles (research R1).
      'react/forbid-dom-props': ['error', { forbid: ['style'] }],
      // Both write markup the page policy blocks: next/image a style attribute, next/script an
      // inline script that is not in the page's hash list (research R1).
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'next/image',
              message: 'Use <img> with width and height: next/image writes a style attribute.',
            },
            {
              name: 'next/script',
              message:
                'Use a script file or the boot script: next/script inline code is not hashed.',
            },
          ],
        },
      ],
    },
  },
  {
    // The preview image is drawn by ImageResponse, which only reads inline styles.
    files: ['app/og.png/route.tsx'],
    rules: { 'react/forbid-dom-props': 'off' },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'tokens/generated/**',
    'coverage/**',
  ]),
])
