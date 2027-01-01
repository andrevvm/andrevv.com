import studio from '@sanity/eslint-config-studio'

export default [
  ...studio,
  {
    files: ['migration/**/*.mjs'],
    languageOptions: {
      globals: Object.fromEntries(
        ['process', 'console', 'URL', 'Buffer', 'fetch', 'setTimeout'].map((name) => [name, 'readonly']),
      ),
    },
  },
]
