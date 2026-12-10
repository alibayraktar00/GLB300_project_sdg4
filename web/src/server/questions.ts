import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

/** Soru fotoğraflarının gizli kovası (supabase/migrations/20261213000000_questions.sql). */
export const QUESTION_PHOTO_BUCKET = 'soru-fotograflari';

/** İmzalı fotoğraf adresinin ömrü (saniye). Sayfa her açıldığında yenisi üretilir. */
export const PHOTO_URL_SECONDS = 120;

export const QUESTION_COLUMNS = 'id, student_id, photo_path, note, status, created_at, answers (id, body, created_at, tutor_id)';

export type QuestionStatus = 'bekliyor' | 'cevaplandi';

export type Answer = {
  id: string;
  body: string;
  created_at: string;
  /** Gönüllünün hesabı silinmişse null (cevap kalır). */
  tutor_id: string | null;
};

export type Question = {
  id: string;
  student_id: string;
  note: string | null;
  status: QuestionStatus;
  created_at: string;
  /** Kısa süreli imzalı adres; üretilemezse null. */
  photo_url: string | null;
  answers: Answer[];
};

type QuestionRow = Omit<Question, 'photo_url'> & { photo_path: string };

/**
 * Oturumdaki kullanıcının görebildiği sorular (en yenisi önce) ve cevapları (eskisi önce). Hangi soruların
 * geleceğine RLS karar verir: öğrenci kendi sorularını, veli çocuklarınınkini, aktif gönüllü atandığı
 * öğrencilerinkini görür. `studentId` verilirse yalnızca o öğrencinin soruları istenir. Fotoğraflar için kısa
 * süreli imzalı adres üretilir (aynı RLS kuralıyla). Sorgu başarısız olursa null.
 */
export async function listQuestions(supabase: SupabaseClient, { studentId }: { studentId?: string } = {}): Promise<Question[] | null> {
  let query = supabase.from('questions').select(QUESTION_COLUMNS);
  if (studentId) query = query.eq('student_id', studentId);
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .order('created_at', { referencedTable: 'answers', ascending: true })
    .limit(50);
  if (error || !data) return null;
  const rows = data as QuestionRow[];
  if (rows.length === 0) return [];

  const urls = new Map<string, string>();
  const { data: signed } = await supabase.storage.from(QUESTION_PHOTO_BUCKET).createSignedUrls(
    rows.map((row) => row.photo_path),
    PHOTO_URL_SECONDS,
  );
  for (const item of signed ?? []) {
    if (item.path && item.signedUrl && !item.error) urls.set(item.path, item.signedUrl);
  }

  return rows.map(({ photo_path, ...row }) => ({ ...row, photo_url: urls.get(photo_path) ?? null }));
}
