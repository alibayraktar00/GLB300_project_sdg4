import { describe, expect, it } from 'vitest';

import { CONSENT_TEXT_VERSION, CONSENT_VERSION_PATTERN } from './consent';

describe('CONSENT_TEXT_VERSION', () => {
  it('veritabanının kabul ettiği biçimdedir (aksi hâlde kayıt ve çocuk hesabı açılamaz)', () => {
    expect(CONSENT_TEXT_VERSION).toMatch(CONSENT_VERSION_PATTERN);
  });

  it.each(['', ' 2026', '2026 12', '2026-12-Taslak', '-2026', 'a'.repeat(41), 'sürüm'])(
    'veritabanının reddedeceği biçim desende de reddedilir: %j',
    (version) => {
      expect(version).not.toMatch(CONSENT_VERSION_PATTERN);
    },
  );
});
