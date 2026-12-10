import { describe, expect, it } from 'vitest';

import { tr } from '@/strings/tr';

import { childFieldErrors, childSchema } from './child';

const valid = { nickname: 'Mavi Kuş', grade: '8', username: 'MaviKus', password: 'sifre12345', consent: 'verdi' };

describe('childSchema', () => {
  it('geçerli bilgiler kabul edilir; kullanıcı adı küçültülür, sınıf sayıya çevrilir', () => {
    const result = childSchema.safeParse(valid);
    expect(result.success && result.data).toMatchObject({ nickname: 'Mavi Kuş', grade: 8, username: 'mavikus' });
  });

  it.each(['Ali 12', 'ali@x.com', 'Ali insta: ali', '', 'a'.repeat(31), 'Ali  Kaya'])(
    'rumuz: gerçek iletişim bilgisi ya da geçersiz ad reddedilir: %j',
    (nickname) => {
      expect(childSchema.safeParse({ ...valid, nickname }).success).toBe(false);
    },
  );

  // Veritabanındaki kuralla aynı (profiles_student_nickname_check, create_child_account): yalnızca temel Latin ve
  // Türkçe harfler. Form, veritabanının reddedeceği bir rumuzu önceden ve kendi hata metniyle reddetmeli.
  it.each(['Zoé', 'Søren', 'Niño', 'Ärger', 'Мария', 'Σοφία', 'ﬁdan', 'Ali.Kaya', ' ', ' - '])(
    'rumuz: veritabanının kabul etmediği harf ya da işaret reddedilir: %j',
    (nickname) => {
      const result = childSchema.safeParse({ ...valid, nickname });
      expect(result.success).toBe(false);
      if (!result.success && nickname.trim() !== '') {
        expect(childFieldErrors(result.error).nickname).toBe(tr.child.errors.nicknameInvalid);
      }
    },
  );

  it.each([
    'Çağrı',
    'IŞIK',
    'ılık İnci',
    'Öykü Şen',
    'Ümit',
    'Hâle',
    'Nîmet',
    'Rûhi',
    'Ay-Işık’ın Kedisi',
    "Can'ın Kuşu",
    'Quixote Wex',
    'a'.repeat(30),
  ])('rumuz: Türkçe ve temel Latin harfleriyle yazılan geçerli rumuz kabul edilir: %j', (nickname) => {
    expect(childSchema.safeParse({ ...valid, nickname }).success).toBe(true);
  });

  it('rumuzun başındaki ve sonundaki boşluklar kırpılır (veritabanı işlevi de kırpar)', () => {
    const result = childSchema.safeParse({ ...valid, nickname: '  Mavi Kuş  ' });
    expect(result.success && result.data.nickname).toBe('Mavi Kuş');
  });

  it.each(['4', '5', '7', '9', '', 'abc', '7.5'])('8. sınıf dışında reddedilir: %j', (grade) => {
    expect(childSchema.safeParse({ ...valid, grade }).success).toBe(false);
  });

  it.each(['ab', 'çağrı', 'ali kaya', '-ali', 'a'.repeat(31), ''])('geçersiz kullanıcı adı: %j', (username) => {
    expect(childSchema.safeParse({ ...valid, username }).success).toBe(false);
  });

  it('zayıf şifre reddedilir', () => {
    for (const password of ['kisa1', 'sadeceharfler', '1234567890']) {
      expect(childSchema.safeParse({ ...valid, password }).success, password).toBe(false);
    }
  });

  it('açık rıza yalnızca açıkça "verdi" gelirse kabul edilir (önceden seçili değil)', () => {
    for (const consent of [undefined, null, '', 'vermedi', 'on', 'true']) {
      const result = childSchema.safeParse({ ...valid, consent });
      expect(result.success, String(consent)).toBe(false);
      if (!result.success) {
        expect(childFieldErrors(result.error).consent).toBe('Devam etmek için bir seçim yapılmalı.');
      }
    }
  });
});
