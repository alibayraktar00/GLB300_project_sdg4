import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

import { SESSION_COLUMNS, type Session } from '@/lib/session';

/** Bir dersin en uzun süresi (dakika): "henüz bitmemiş" dersleri sorgularken başlangıç sınırı için. */
const MAX_DURATION_MS = 90 * 60 * 1000;

/**
 * Oturumdaki kullanıcının görebildiği dersler (en geç başlayan 200 ders; sıralamayı splitSessions yapar). Hangi derslerin geleceğine RLS karar
 * verir: gönüllü atandığı öğrencilerle kendi derslerini, öğrenci kendi derslerini, veli çocuklarınınkini görür.
 * `notEndedAt` verilirse yalnızca o anda henüz bitmemiş olabilecek dersler istenir. Sorgu başarısız olursa null.
 */
export async function listSessions(
  supabase: SupabaseClient,
  { notEndedAt }: { notEndedAt?: Date } = {},
): Promise<Session[] | null> {
  let query = supabase.from('sessions').select(SESSION_COLUMNS);
  if (notEndedAt) query = query.gt('starts_at', new Date(notEndedAt.getTime() - MAX_DURATION_MS).toISOString());
  const { data, error } = await query.order('starts_at', { ascending: false }).limit(200);
  if (error || !data) return null;
  return data as Session[];
}

/**
 * Öğrenci rumuzları (profiles.display_name). RLS: veli çocuklarının, gönüllü atandığı öğrencilerin profilini okur.
 * Okunamayan kimlik haritada olmaz.
 */
export async function listStudentNames(supabase: SupabaseClient, ids: readonly string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { data } = await supabase.from('profiles').select('id, display_name').in('id', [...new Set(ids)]);
  return new Map((data ?? []).map((row) => [String(row.id), String(row.display_name)]));
}

export type AssignedStudent = { id: string; name: string };

/** Gönüllüye atanmış öğrenciler, rumuza göre sıralı (ders formundaki seçim). Sorgu başarısız olursa null. */
export async function listAssignedStudents(supabase: SupabaseClient, tutorId: string): Promise<AssignedStudent[] | null> {
  const { data, error } = await supabase.from('tutor_assignments').select('student_id').eq('tutor_id', tutorId);
  if (error || !data) return null;
  const ids = data.map((row) => String(row.student_id));
  const names = await listStudentNames(supabase, ids);
  return ids
    .map((id) => ({ id, name: names.get(id) ?? '' }))
    .filter((student) => student.name !== '')
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}
