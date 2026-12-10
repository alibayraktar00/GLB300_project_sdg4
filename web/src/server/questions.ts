import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

/** Soru fotoğraflarının gizli kovası (supabase/migrations/20261213000000_questions.sql). */
export const QUESTION_PHOTO_BUCKET = 'soru-fotograflari';

/** İmzalı fotoğraf adresinin ömrü (saniye). Sayfa her açıldığında yenisi üretilir. */
export const PHOTO_URL_SECONDS = 120;

export type QuestionStatus = 'bekliyor' | 'cevaplandi';

export type Answer = { id: string; body: string; created_at: string };

export type StudentQuestion = {
  id: string;
  note: string | null;
  status: QuestionStatus;
  created_at: string;
  /** Kısa süreli imzalı adres; üretilemezse null. */
  photo_url: string | null;
  answers: Answer[];
};

type QuestionRow = Omit<StudentQuestion, 'photo_url'> & { photo_path: string };

/**
 * Öğrencinin soruları (en yenisi önce) ve cevapları. Yetki RLS'tedir: öğrenci yalnızca kendi sorularını ve
 * onlara gelen cevapları okur. Fotoğraflar için kısa süreli imzalı adres üretilir. Sorgu başarısız olursa null.
 */
export async function listStudentQuestions(supabase: SupabaseClient, studentId: string): Promise<StudentQuestion[] | null> {
  const { data, error } = await supabase
    .from('questions')
    .select('id, photo_path, note, status, created_at, answers (id, body, created_at)')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .order('created_at', { referencedTable: 'answers', ascending: true })
    .limit(50);
  if (error || !data) return null;
  const rows = data as QuestionRow[];
  if (rows.length === 0) return [];

  const urls = new Map<string, string>();
  const { data: signed } = await supabase.storage
    .from(QUESTION_PHOTO_BUCKET)
    .createSignedUrls(
      rows.map((row) => row.photo_path),
      PHOTO_URL_SECONDS,
    );
  for (const item of signed ?? []) {
    if (item.path && item.signedUrl && !item.error) urls.set(item.path, item.signedUrl);
  }

  return rows.map(({ photo_path, ...row }) => ({ ...row, photo_url: urls.get(photo_path) ?? null }));
}
