import type { Options } from '@greener-games/vite-branding';

/** Waypoint's own wording, and the theme variables each brand colour replaces. */
export const brandingOptions: Options = {
  defaults: {
    name: 'Waypoint',
    title: '{name}',
    tagline: 'Sign in to see the strategy',
    description: "Each discipline's yearly strategy, goals and progress.",
  },
  targets: {
    primary: [
      ['color-primary-ink', 700],
      ['color-primary-wash', 100],
    ],
    neutral: [
      ['color-rule', 200],
      ['color-rule-strong', 300],
      ['color-ink-3', 400],
      ['color-control', 600],
    ],
  },
  // The "night chart" theme has its own values for these.
  darkRoles: ['primary', 'success', 'warning', 'danger', 'info', 'neutral'],
};
