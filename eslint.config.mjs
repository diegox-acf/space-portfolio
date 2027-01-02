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

// Both write markup the page policy blocks: next/image a style attribute, next/script an
// inline script that is not in the page's hash list (research R1).
const policyPaths = [
  {
    name: 'next/image',
    message: 'Use <img> with width and height: next/image writes a style attribute.',
  },
  {
    name: 'next/script',
    message: 'Use a script file or the boot script: next/script inline code is not hashed.',
  },
]

// 3D code stays out of every plain page's first load (feature 02, plan › Structure Decision).
// A dynamic import() is allowed: that is how the device-check chunk and the loader arrive.
const universeMessage =
  'Universe code loads only through a dynamic import() of src/universe/ (feature 02, D-062).'
const universePatterns = [
  { group: ['three', 'three/*'], message: universeMessage },
  { group: ['@react-three/*'], message: universeMessage },
  { group: ['gsap', 'gsap/*', '@gsap/react'], message: universeMessage },
  { group: ['maath', 'maath/*', 'detect-gpu'], message: universeMessage },
  { regex: '(^|/)universe(/|$)', message: universeMessage },
]

// The terminal is downloaded on its first opening, and its ambers belong to its screen (D-109, D-111).
const terminalPatterns = [
  {
    regex: '(^|/)terminal/',
    message: 'The terminal loads only through a dynamic import() of src/terminal/ (D-111).',
  },
  {
    regex: 'generated/terminal(\\.|$)',
    message: "The terminal's own tokens are only for src/terminal/ (D-109).",
  },
]

// The ship cursor arrives after the first paint, and never on a phone (feature 08, D-134).
const cursorPatterns = [
  {
    regex: '(^|/)cursor/',
    allowTypeImports: true,
    message: 'The ship cursor loads only through a dynamic import() of src/cursor/ (D-134).',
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
      'no-restricted-imports': ['error', { paths: policyPaths, patterns: terminalPatterns }],
    },
  },
  {
    files: [
      'app/**/*.{ts,tsx}',
      'src/plain/**/*.{ts,tsx}',
      'src/ui/**/*.{ts,tsx}',
      'src/state/**/*.{ts,tsx}',
      'src/lib/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: policyPaths,
          patterns: [...universePatterns, ...terminalPatterns, ...cursorPatterns],
        },
      ],
    },
  },
  {
    // Its own small program: no React and no 3D (D-134).
    files: ['src/cursor/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...policyPaths, 'react', 'react-dom'],
          patterns: [...universePatterns, ...terminalPatterns],
        },
      ],
    },
  },
  {
    files: ['src/terminal/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: policyPaths,
          patterns: [
            ...universePatterns,
            {
              group: ['react-markdown', 'remark*', 'rehype*'],
              message: 'Half the budget: use src/terminal/markdown.ts (D-111).',
            },
          ],
        },
      ],
    },
  },
  {
    // The picture files are drawn by ImageResponse, which only reads inline styles.
    files: ['app/og.png/route.tsx', 'app/planet-404-patch.png/route.tsx'],
    rules: { 'react/forbid-dom-props': 'off' },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'tokens/generated/**',
    'src/sky/data/**',
    'coverage/**',
    // Playwright output (git-ignored); traces hold copies of the built scripts.
    'test-results/**',
    'playwright-report/**',
    // Copies of minified build output, shaped like a real export for the build-script tests.
    'tests/fixtures/**/*.js',
  ]),
])
