import { describe, expect, it } from 'vitest';

import { tr } from '@/strings/tr';

import { checkAnswer, MAX_ANSWER_LENGTH } from './answer';

const Q = '0b6f9e2a-1c3d-4e5f-8a9b-0c1d2e3f4a5b';
const errors = tr.tutorQuestions.errors;

describe('gönüllü cevabı denetimi', () => {
  it('geçerli cevabı kırparak kabul eder', () => {
    expect(checkAnswer(Q, '  1. adım: tabanları eşitle.\n2. adım: üsleri topla.  ')).toEqual({
      ok: true,
      questionId: Q,
      body: '1. adım: tabanları eşitle.\n2. adım: üsleri topla.',
    });
  });

  it('boş ya da yalnızca boşluk olan cevap reddedilir', () => {
    expect(checkAnswer(Q, null)).toEqual({ ok: false, field: 'body', error: errors.answerRequired });
    expect(checkAnswer(Q, ' \n ')).toEqual({ ok: false, field: 'body', error: errors.answerRequired });
  });

  it('en çok 5000 karakter; karakterler veritabanı gibi sayılır', () => {
    expect(MAX_ANSWER_LENGTH).toBe(5000);
    expect(checkAnswer(Q, 'a'.repeat(5000))).toMatchObject({ ok: true });
    expect(checkAnswer(Q, 'a'.repeat(5001))).toEqual({ ok: false, field: 'body', error: errors.answerTooLong });
    expect(checkAnswer(Q, '😀'.repeat(5000))).toMatchObject({ ok: true });
  });

  it('soru kimliği geçerli değilse veritabanına gidilmez', () => {
    for (const id of [null, '', 'abc', `${Q}' or 1=1`]) {
      expect(checkAnswer(id, 'cevap')).toEqual({ ok: false, field: 'form', error: errors.notAllowed });
    }
  });
});
