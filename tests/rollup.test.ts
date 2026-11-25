import { describe, expect, it } from 'vitest';
import { dueEnd, nextDue, quarterEnd } from '../functions/src/cadence';
import {
  goalProgress,
  isActive,
  metricProgress,
  rolledUpStatus,
  worst,
  type ProgressChild,
  type ProgressGoal,
} from '../functions/src/rollup';
import type { Metric, Status } from '../functions/src/types';

const metric = (over: Partial<Metric> = {}): Metric => ({
  unit: '%',
  direction: 'increase',
  baseline: 0,
  target: 100,
  current: 0,
  ...over,
});

const goal = (over: Partial<ProgressGoal> = {}): ProgressGoal => ({
  kind: 'action',
  type: null,
  status: 'on_track',
  metric: null,
  tasks: [],
  ...over,
});

const child = (
  kind: ProgressChild['kind'],
  progress: number | null,
  status: Status = 'on_track',
): ProgressChild => ({ kind, progress, status });

describe('worst / rolledUpStatus (ROLL-1)', () => {
  it('ranks off_track > at_risk > on_track', () => {
    expect(worst(['on_track', 'at_risk'])).toBe('at_risk');
    expect(worst(['at_risk', 'off_track', 'on_track'])).toBe('off_track');
    expect(worst([])).toBe('on_track');
  });

  it('ignores done, paused and cancelled', () => {
    expect(worst(['done', 'paused', 'cancelled'])).toBe('on_track');
    expect(worst(['done', 'at_risk'])).toBe('at_risk');
    expect(isActive('paused')).toBe(false);
  });

  it("takes the worst of the goal's own status and its children", () => {
    expect(rolledUpStatus('on_track', ['at_risk', 'on_track'])).toBe('at_risk');
    expect(rolledUpStatus('off_track', ['on_track'])).toBe('off_track');
    expect(rolledUpStatus('on_track', ['cancelled', 'done'])).toBe('on_track');
  });

  it('keeps an inactive goal at its own status', () => {
    expect(rolledUpStatus('done', ['off_track'])).toBe('done');
    expect(rolledUpStatus('cancelled', ['at_risk'])).toBe('cancelled');
  });
});

describe('metricProgress (GOAL-5)', () => {
  it('measures increase and decrease metrics', () => {
    expect(metricProgress(metric({ baseline: 78, target: 95, current: 86.5 }))).toBe(50);
    expect(
      metricProgress(metric({ direction: 'decrease', baseline: 900, target: 300, current: 600 })),
    ).toBe(50);
  });

  it('clamps to 0–100 and guards target === baseline', () => {
    expect(metricProgress(metric({ current: 150 }))).toBe(100);
    expect(metricProgress(metric({ current: -20 }))).toBe(0);
    expect(metricProgress(metric({ baseline: 5, target: 5, current: 5 }))).toBe(100);
    expect(
      metricProgress(metric({ direction: 'decrease', baseline: 5, target: 5, current: 4 })),
    ).toBe(100);
  });

  it('rounds to one decimal place', () => {
    expect(metricProgress(metric({ target: 3, current: 1 }))).toBe(33.3);
  });
});

describe('goalProgress (ROLL-2)', () => {
  const task = (done: boolean) => ({ title: 't', due: null, done });

  it('counts an action as done, or by its tasks', () => {
    expect(goalProgress(goal({ status: 'done' }), [])).toBe(100);
    expect(goalProgress(goal({ tasks: [task(true), task(false), task(false)] }), [])).toBe(33.3);
    expect(goalProgress(goal(), [])).toBe(0);
  });

  it('gives a project key result the share of its actions done, ignoring cancelled ones', () => {
    const kr = goal({ kind: 'key_result', type: 'project' });
    expect(
      goalProgress(kr, [
        child('action', 100),
        child('action', 0),
        child('action', 100, 'cancelled'),
      ]),
    ).toBe(50);
  });

  it('uses the measure for quick wins that have one, and actions otherwise', () => {
    const measured = goal({
      kind: 'key_result',
      type: 'quick_wins',
      metric: metric({ current: 40 }),
    });
    expect(goalProgress(measured, [child('action', 100)])).toBe(40);
    const unmeasured = goal({ kind: 'key_result', type: 'quick_wins' });
    expect(goalProgress(unmeasured, [child('action', 100), child('action', 0)])).toBe(50);
    expect(goalProgress(unmeasured, [])).toBeNull();
  });

  it('uses the measure first for measure-type key results too', () => {
    const kr = goal({ kind: 'key_result', type: 'measure', metric: metric({ current: 70 }) });
    expect(goalProgress(kr, [child('action', 0)])).toBe(70);
  });

  it('falls back to a project metric when it has no actions yet', () => {
    const kr = goal({ kind: 'key_result', type: 'project', metric: metric({ current: 25 }) });
    expect(goalProgress(kr, [])).toBe(25);
  });

  it('averages key results for objectives, and objectives for pillars', () => {
    expect(
      goalProgress(goal({ kind: 'objective' }), [child('key_result', 20), child('key_result', 60)]),
    ).toBe(40);
    expect(
      goalProgress(goal({ kind: 'objective' }), [child('action', 100), child('action', 0)]),
    ).toBe(50);
    expect(
      goalProgress(goal({ kind: 'pillar' }), [child('objective', 10), child('objective', 50)]),
    ).toBe(30);
    expect(goalProgress(goal({ kind: 'pillar' }), [])).toBeNull();
  });
});

describe('nextDue (UPD-2, UPD-5)', () => {
  const at = (iso: string) => new Date(iso);
  const ctx = { due: null };

  it('adds days for weekly and fortnightly', () => {
    expect(nextDue(at('2027-01-04T09:00:00Z'), 'weekly', ctx)?.toISOString()).toBe(
      '2027-01-11T09:00:00.000Z',
    );
    expect(nextDue(at('2027-01-04T09:00:00Z'), 'fortnightly', ctx)?.toISOString()).toBe(
      '2027-01-18T09:00:00.000Z',
    );
  });

  it('adds calendar months, clamping to shorter months', () => {
    expect(nextDue(at('2027-11-15T09:00:00Z'), 'quarterly', ctx)?.toISOString()).toBe(
      '2028-02-15T09:00:00.000Z',
    );
    expect(nextDue(at('2028-01-31T09:00:00Z'), 'monthly', ctx)?.toISOString()).toBe(
      '2028-02-29T09:00:00.000Z',
    );
  });

  it("is the end of the due date in London for 'due' (YEAR-2)", () => {
    // 30 Jun is in BST, so the quarter ends at 22:59:59.999 UTC.
    expect(quarterEnd(2027, 2).toISOString()).toBe('2027-06-30T22:59:59.999Z');
    expect(quarterEnd(2027, 4).toISOString()).toBe('2027-12-31T23:59:59.999Z');
    expect(nextDue(at('2027-01-04T09:00:00Z'), 'due', { due: '2027-Q3' })?.toISOString()).toBe(
      '2027-09-30T22:59:59.999Z',
    );
    expect(nextDue(at('2027-01-04T09:00:00Z'), 'due', ctx)).toBeNull();
  });

  it('ends a whole year on 31 Dec and a day at its London midnight', () => {
    expect(dueEnd('2028')?.toISOString()).toBe('2028-12-31T23:59:59.999Z');
    expect(dueEnd('2026-Q4')?.toISOString()).toBe('2026-12-31T23:59:59.999Z');
    // 14 May is in BST; 14 Jan is in GMT.
    expect(dueEnd('2027-05-14')?.toISOString()).toBe('2027-05-14T22:59:59.999Z');
    expect(dueEnd('2027-01-14')?.toISOString()).toBe('2027-01-14T23:59:59.999Z');
  });

  it('has no end for a missing or malformed due date', () => {
    for (const due of [null, '', 'next', 'Q2', '2027-Q5', '2027-02-30', '2027-13-01']) {
      expect(dueEnd(due)).toBeNull();
    }
  });

  it("expects nothing for 'none'", () => {
    expect(nextDue(at('2027-01-04T09:00:00Z'), 'none', ctx)).toBeNull();
  });
});
