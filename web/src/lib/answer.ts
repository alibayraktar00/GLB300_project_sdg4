import { tr } from '@/strings/tr';

/**
 * Gönüllü cevabı doğrulaması (saf yardımcı). Veritabanındaki kuralla aynıdır: boşluklar kırpıldıktan sonra
 * 1–5000 karakter (supabase/migrations/20261213000000_questions.sql, answers.body). Birini değiştirirken ötekini de
 * değiştirin.
 */
export const MAX_ANSWER_LENGTH = 5000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AnswerCheck =
  | { ok: true; questionId: string; body: string }
  | { ok: false; field: 'body' | 'form'; error: string };

export function checkAnswer(questionId: FormDataEntryValue | null, body: FormDataEntryValue | null): AnswerCheck {
  const errors = tr.tutorQuestions.errors;
  if (typeof questionId !== 'string' || !UUID.test(questionId)) return { ok: false, field: 'form', error: errors.notAllowed };
  const text = typeof body === 'string' ? body.trim() : '';
  if (text === '') return { ok: false, field: 'body', error: errors.answerRequired };
  // Veritabanı karakter sayar (char_length); emoji gibi iki birimlik karakterler de bir sayılır.
  if (Array.from(text).length > MAX_ANSWER_LENGTH) return { ok: false, field: 'body', error: errors.answerTooLong };
  return { ok: true, questionId, body: text };
}
