import { describe, expect, it } from 'vitest';

import { parseTopicId, parseTopicIds, planProgress } from './catch-up-plan';

describe('planProgress', () => {
  it('yalnızca plandaki ünitelerden bitirilenleri sayar', () => {
    expect(
      planProgress([
        { missed: true, completed_at: '2026-12-20T10:00:00Z' },
        { missed: true, completed_at: null },
        { missed: true, completed_at: null },
        // Plandan çıkarılmış ama önceden bitirilmiş ünite sayılmaz.
        { missed: false, completed_at: '2026-12-19T10:00:00Z' },
      ]),
    ).toEqual({ done: 1, total: 3, fraction: 1 / 3 });
  });

  it('plan boşsa ilerleme 0 olur (sıfıra bölme yok)', () => {
    expect(planProgress([])).toEqual({ done: 0, total: 0, fraction: 0 });
    expect(planProgress([{ missed: false, completed_at: null }])).toEqual({ done: 0, total: 0, fraction: 0 });
  });

  it('hepsi bitince 1 olur', () => {
    expect(planProgress([{ missed: true, completed_at: '2026-12-20T10:00:00Z' }]).fraction).toBe(1);
  });
});

describe('parseTopicId / parseTopicIds', () => {
  it('pozitif tam sayıları okur', () => {
    expect(parseTopicId('1')).toBe(1);
    expect(parseTopicId('12')).toBe(12);
    expect(parseTopicId('32767')).toBe(32767);
  });

  it('geçersiz değerleri reddeder', () => {
    for (const value of ['', '0', '-1', '1.5', '01', 'abc', '1 OR 1=1', '32768', '999999']) {
      expect(parseTopicId(value), value).toBeNull();
    }
    expect(parseTopicId(null)).toBeNull();
    expect(parseTopicId(new File([], 'x.txt'))).toBeNull();
  });

  it('geçersizleri atlar, tekrarları bir kez sayar', () => {
    expect(parseTopicIds(['3', '1', 'x', '3', '0', '7'])).toEqual([3, 1, 7]);
    expect(parseTopicIds([])).toEqual([]);
  });
});
