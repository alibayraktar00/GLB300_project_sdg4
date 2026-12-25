import { describe, expect, it } from 'vitest';

import { isDeletionConfirmed } from './account-deletion';

describe('isDeletionConfirmed', () => {
  it('SİL yazılınca onaylar; küçük harf, boşluk ve ayrık noktalı İ de olur', () => {
    for (const value of ['SİL', ' SİL ', 'sil', 'Sil', 'SI\u0307L']) expect(isDeletionConfirmed(value), value).toBe(true);
  });

  it('başka hiçbir şeyi kabul etmez', () => {
    for (const value of ['', 'SIL', 'SİLL', 'evet', null, new File([], 'SİL')]) {
      expect(isDeletionConfirmed(value), String(value)).toBe(false);
    }
  });
});
