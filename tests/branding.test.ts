import { readFileSync } from 'node:fs';
import { brandCss, parseBrand } from '@greener-games/vite-branding';
import { describe, expect, it } from 'vitest';
import { brandingOptions } from '../branding.config';

const ROLES = [
  'primary',
  'secondary',
  'accent',
  'success',
  'warning',
  'danger',
  'info',
  'neutral',
  'background',
  'surface',
  'text',
  'textMuted',
];

describe('NFR-9: instance branding', () => {
  const theme = readFileSync('src/assets/main.css', 'utf8').replace(/\r\n/g, '\n');
  const colors = Object.fromEntries(ROLES.map((role) => [role, '#123456']));
  const out = brandCss(
    parseBrand(JSON.stringify({ colors }), null, null, brandingOptions.defaults),
    brandingOptions.targets,
    brandingOptions.darkRoles,
  );

  it('never puts a light setting over a dark value', () => {
    const night = /\n\.dark \{([\s\S]*?)\n\}/.exec(theme)![1];
    const everyMode = /(^|\n):root \{([^}]*)\}/.exec(out)?.[2] ?? '';
    const tokens = [...night.matchAll(/(--[\w-]+):/g)].map((match) => match[1]);
    expect(tokens.length).toBeGreaterThan(10);
    expect(tokens.filter((token) => everyMode.includes(`${token}:`))).toEqual([]);
  });

  it('only overrides variables the theme defines or reads', () => {
    const targets = Object.values(brandingOptions.targets ?? {}).flat();
    const used = (name: string) => theme.includes(`--${name}:`) || theme.includes(`var(--${name},`);
    expect(targets.filter(([name]) => !used(name))).toEqual([]);
  });
});
