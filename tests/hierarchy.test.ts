import { describe, expect, it } from 'vitest';
import type { Goal } from '../src/types/goal';
import { nextOrder, relatedMap, withCodes } from '../src/utils/hierarchy';

// Just the fields numbering reads; the rest of a Goal doesn't matter here.
const g = (
  id: string,
  parentId: string | null,
  order: number,
  kind: Goal['kind'] = 'action',
  discipline: string | null = null,
) => ({ id, parentId, order, kind, title: id, discipline, relatedIds: [] }) as unknown as Goal;

describe('outline numbers (withCodes)', () => {
  it('numbers each level by position, whatever order the goals arrive in', () => {
    const goals = [
      g('a2', 'k', 2),
      g('p2', null, 2, 'pillar', 'dev'),
      g('k', 'o', 1, 'key_result'),
      g('a1', 'k', 1),
      g('o', 'p1', 1, 'objective'),
      g('p1', null, 1, 'pillar', 'dev'),
    ];
    const code = Object.fromEntries(withCodes(goals).map((x) => [x.id, x.code]));
    expect(code).toEqual({ p1: '1', p2: '2', o: '1.1', k: '1.1.1', a1: '1.1.1.1', a2: '1.1.1.2' });
  });

  it('closes gaps left by deleted items and leaves orphans unnumbered', () => {
    const code = Object.fromEntries(
      withCodes([
        g('p', null, 1, 'pillar', 'dev'),
        g('x', 'p', 5),
        g('y', 'p', 9),
        g('lost', 'gone', 1),
      ]).map((x) => [x.id, x.code]),
    );
    expect(code).toEqual({ p: '1', x: '1.1', y: '1.2', lost: '' });
  });

  it('numbers pillars within each discipline and passes the discipline down', () => {
    const out = withCodes([
      g('d1', null, 1, 'pillar', 'dev'),
      g('v1', null, 1, 'pillar', 'vis'),
      g('v2', null, 2, 'pillar', 'vis'),
      g('vo', 'v2', 1, 'objective'),
    ]);
    const by = Object.fromEntries(out.map((x) => [x.id, `${x.discipline}:${x.code}`]));
    expect(by).toEqual({ d1: 'dev:1', v1: 'vis:1', v2: 'vis:2', vo: 'vis:2.1' });
  });

  it('shows a related link on both items and drops links to missing items', () => {
    const a = { ...g('a', null, 1, 'pillar', 'dev'), relatedIds: ['b', 'gone'] };
    const map = relatedMap([a, g('b', null, 2, 'pillar', 'vis')]);
    expect(map.get('a')).toEqual(['b']);
    expect(map.get('b')).toEqual(['a']);
  });

  it('puts new items last under their parent', () => {
    expect(nextOrder([g('x', 'p', 5), g('y', 'p', 9), g('z', 'q', 20)], 'p')).toBe(10);
    expect(nextOrder([], 'p')).toBe(1);
  });
});
