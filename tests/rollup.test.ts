import { describe, expect, it } from 'vitest';
import { nextDue } from '../functions/src/cadence';
import {
  goalProgress,
  isActive,
  metricProgress,
  rolledUpStatus,
  worst,
} from '../functions/src/rollup';
import type { Metric } from '../functions/src/types';

const metric = (over: Partial<Metric> = {}): Metric => ({
  unit: '%',
  direction: 'increase',
  baseline: 0,
  target: 100,
  current: 0,
  ...over,
});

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
  it('measures increase metrics', () => {
    expect(metricProgress(metric({ baseline: 78, target: 95, current: 86.5 }))).toBe(50);
  });

  it('measures decrease metrics via the negative denominator', () => {
    expect(
      metricProgress(metric({ direction: 'decrease', baseline: 900, target: 300, current: 600 })),
    ).toBe(50);
    expect(
      metricProgress(metric({ direction: 'decrease', baseline: 18, target: 8, current: 18 })),
    ).toBe(0);
  });

  it('clamps to 0–100', () => {
    expect(metricProgress(metric({ current: 150 }))).toBe(100);
    expect(metricProgress(metric({ current: -20 }))).toBe(0);
  });

  it('guards target === baseline', () => {
    expect(metricProgress(metric({ baseline: 5, target: 5, current: 5 }))).toBe(100);
    expect(metricProgress(metric({ baseline: 5, target: 5, current: 4 }))).toBe(0);
    expect(
      metricProgress(metric({ direction: 'decrease', baseline: 5, target: 5, current: 4 })),
    ).toBe(100);
  });

  it('rounds to one decimal place', () => {
    expect(metricProgress(metric({ target: 3, current: 1 }))).toBe(33.3);
  });
});

describe('goalProgress (ROLL-2)', () => {
  const kr = (progress: number | null, status: 'on_track' | 'cancelled' = 'on_track') => ({
    kind: 'key_result' as const,
    status,
    progress,
  });

  it('uses the metric for key results', () => {
    expect(goalProgress({ kind: 'key_result', metric: metric({ current: 40 }) }, [])).toBe(40);
  });

  it("averages an objective's KRs, unweighted", () => {
    expect(goalProgress({ kind: 'objective', metric: null }, [kr(20), kr(60)])).toBe(40);
  });

  it('ignores initiatives, cancelled KRs and KRs without progress', () => {
    const initiative = { kind: 'initiative' as const, status: 'on_track' as const, progress: null };
    expect(
      goalProgress({ kind: 'objective', metric: null }, [
        kr(30),
        kr(90, 'cancelled'),
        kr(null),
        initiative,
      ]),
    ).toBe(30);
  });

  it("averages a pillar's objectives", () => {
    const objective = (progress: number) => ({
      kind: 'objective' as const,
      status: 'on_track' as const,
      progress,
    });
    expect(goalProgress({ kind: 'pillar', metric: null }, [objective(10), objective(50)])).toBe(30);
  });

  it('returns null when nothing is measurable', () => {
    expect(goalProgress({ kind: 'objective', metric: null }, [])).toBeNull();
    expect(goalProgress({ kind: 'initiative', metric: null }, [kr(50)])).toBeNull();
  });
});

describe('nextDue (UPD-2, UPD-5)', () => {
  const at = (iso: string) => new Date(iso);

  it('adds days for weekly and fortnightly', () => {
    expect(nextDue(at('2027-01-04T09:00:00Z'), 'weekly').toISOString()).toBe(
      '2027-01-11T09:00:00.000Z',
    );
    expect(nextDue(at('2027-01-04T09:00:00Z'), 'fortnightly').toISOString()).toBe(
      '2027-01-18T09:00:00.000Z',
    );
  });

  it('adds calendar months for monthly and quarterly', () => {
    expect(nextDue(at('2027-01-15T09:00:00Z'), 'monthly').toISOString()).toBe(
      '2027-02-15T09:00:00.000Z',
    );
    expect(nextDue(at('2027-11-15T09:00:00Z'), 'quarterly').toISOString()).toBe(
      '2028-02-15T09:00:00.000Z',
    );
  });

  it('clamps to the end of shorter months', () => {
    expect(nextDue(at('2027-01-31T09:00:00Z'), 'monthly').toISOString()).toBe(
      '2027-02-28T09:00:00.000Z',
    );
    expect(nextDue(at('2028-01-31T09:00:00Z'), 'monthly').toISOString()).toBe(
      '2028-02-29T09:00:00.000Z',
    );
  });
});
