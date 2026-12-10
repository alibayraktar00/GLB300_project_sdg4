'use server';

import { revalidatePath } from 'next/cache';

import { checkAnswer } from '@/lib/answer';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

export type AnswerState = { bodyError?: string; formError?: string; sent?: boolean } | null;

/**
 * Gönüllünün cevabını kaydeder. Yazar oturumdaki gönüllüdür (`answers.tutor_id` varsayılanı); yalnızca
 * kendisine atanmış öğrencinin sorusuna yazabilir (RLS). Cevap eklenince soru tetikleyiciyle "cevaplandi" olur.
 */
export async function answerQuestion(_previous: AnswerState, formData: FormData): Promise<AnswerState> {
  await requireRole('gonullu');
  const errors = tr.tutorQuestions.errors;

  const checked = checkAnswer(formData.get('question_id'), formData.get('body'));
  if (!checked.ok) return checked.field === 'body' ? { bodyError: checked.error } : { formError: checked.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('answers').insert({ question_id: checked.questionId, body: checked.body });
    // 42501: RLS (atanmamış öğrenci ya da hesap aktif değil).
    if (error) return { formError: error.code === '42501' ? errors.notAllowed : errors.unavailable };
  } catch {
    return { formError: errors.unavailable };
  }

  revalidatePath('/gonullu/sorular');
  return { sent: true };
}
