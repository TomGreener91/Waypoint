import { describe, expect, it } from 'vitest';
import type { Goal } from '../src/types/goal';
import { nextOrder, withCodes } from '../src/utils/hierarchy';

// Just the fields numbering reads; the rest of a Goal doesn't matter here.
const g = (id: string, parentId: string | null, order: number, kind: Goal['kind'] = 'action') =>
  ({ id, parentId, order, kind, title: id }) as Goal;

describe('outline numbers (withCodes)', () => {
  it('numbers each level by position, whatever order the goals arrive in', () => {
    const goals = [
      g('a2', 'k', 2),
      g('p2', null, 2, 'pillar'),
      g('k', 'o', 1, 'key_result'),
      g('a1', 'k', 1),
      g('o', 'p1', 1, 'objective'),
      g('p1', null, 1, 'pillar'),
    ];
    const code = Object.fromEntries(withCodes(goals).map((x) => [x.id, x.code]));
    expect(code).toEqual({ p1: '1', p2: '2', o: '1.1', k: '1.1.1', a1: '1.1.1.1', a2: '1.1.1.2' });
  });

  it('closes gaps left by deleted items and leaves orphans unnumbered', () => {
    const code = Object.fromEntries(
      withCodes([
        g('p', null, 1, 'pillar'),
        g('x', 'p', 5),
        g('y', 'p', 9),
        g('lost', 'gone', 1),
      ]).map((x) => [x.id, x.code]),
    );
    expect(code).toEqual({ p: '1', x: '1.1', y: '1.2', lost: '' });
  });

  it('puts new items last under their parent', () => {
    expect(nextOrder([g('x', 'p', 5), g('y', 'p', 9), g('z', 'q', 20)], 'p')).toBe(10);
    expect(nextOrder([], 'p')).toBe(1);
  });
});
