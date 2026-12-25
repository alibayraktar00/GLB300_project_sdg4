import { describe, expect, it } from 'vitest';

import { pickDailyGoal } from './daily-goal';

const topics = [{ id: 3 }, { id: 1 }, { id: 2 }];
const row = (topic_id: number, done: boolean, missed = true) => ({
  topic_id,
  missed,
  completed_at: done ? '2026-12-20T10:00:00Z' : null,
});

describe('pickDailyGoal', () => {
  it('plandaki ilk bitmemiş üniteyi müfredat sırasıyla seçer (satır sırası ya da kimlik önemli değil)', () => {
    expect(pickDailyGoal(topics, [row(2, false), row(1, false), row(3, true)])).toEqual({ kind: 'unit', topic: { id: 1 } });
  });

  it('plandan çıkarılmış üniteyi atlar', () => {
    expect(pickDailyGoal(topics, [row(3, false, false), row(2, false)])).toEqual({ kind: 'unit', topic: { id: 2 } });
  });

  it('plan yoksa, yalnızca çıkarılmış ya da listede olmayan üniteler varsa "no-plan"', () => {
    expect(pickDailyGoal(topics, [])).toEqual({ kind: 'no-plan' });
    expect(pickDailyGoal(topics, [row(1, true, false), row(99, false)])).toEqual({ kind: 'no-plan' });
  });

  it('plandaki bütün üniteler bittiyse "finished"', () => {
    expect(pickDailyGoal(topics, [row(1, true), row(2, true), row(3, false, false)])).toEqual({ kind: 'finished' });
  });
});
