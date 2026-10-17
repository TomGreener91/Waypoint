export default {
  extends: [
    // Base CSS catching “real” problems
    'stylelint-config-standard',
    // Tailwind-aware adjustments (prevents false positives on @tailwind, @apply, etc.)
    'stylelint-config-tailwindcss',
    // Vue SFC parsing + Vue-specific tuning (MUST be last so its customSyntax is applied)
    'stylelint-config-recommended-vue',
  ],
  plugins: ['stylelint-order'],
  overrides: [
    {
      files: ['**/*.vue', '**/*.html'],
      customSyntax: 'postcss-html', // parse <style> blocks in .vue
    },
  ],
  rules: {
    // add any team preferences here
    'block-no-empty': null,
    'no-empty-source': null,
    // Tailwind 4 directives the shared config doesn't know yet (@reference in SFC <style>).
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'tailwind',
          'apply',
          'layer',
          'config',
          'theme',
          'plugin',
          'custom-variant',
          'reference',
          'utility',
          'variant',
          'source',
        ],
      },
    ],
  },
  ignoreFiles: ['**/dist/**/*', 'node_modules/**/*'],
};
