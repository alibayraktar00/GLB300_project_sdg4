import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

import { planProgress, type PlanProgress, type TopicProgress } from '@/lib/catch-up-plan';

/**
 * Öğrencinin plan satırları (`public.topic_progress`). RLS: öğrenci yalnızca kendi satırlarını, veli yalnızca
 * çocuklarının satırlarını okur; gönüllü hiçbirini göremez. Sorgu başarısız olursa null döner.
 */
export async function listOwnProgress(supabase: SupabaseClient, studentId: string): Promise<TopicProgress[] | null> {
  const { data, error } = await supabase
    .from('topic_progress')
    .select('topic_id, missed, completed_at')
    .eq('student_id', studentId);
  if (error || !data) return null;
  return data as TopicProgress[];
}

/**
 * Veli paneli: her çocuğun plan ilerlemesi. Yalnızca sayılar döner; hangi ünitenin ne zaman bittiği sayfaya
 * taşınmaz. Sorgu başarısız olursa null döner (panel ilerlemeyi göstermez, çocuk listesi yine görünür).
 */
export async function listChildrenProgress(
  supabase: SupabaseClient,
  childIds: readonly string[],
): Promise<Map<string, PlanProgress> | null> {
  if (childIds.length === 0) return new Map();
  const { data, error } = await supabase
    .from('topic_progress')
    .select('student_id, missed, completed_at')
    .in('student_id', [...childIds]);
  if (error || !data) return null;

  const byChild = new Map<string, Pick<TopicProgress, 'missed' | 'completed_at'>[]>();
  for (const row of data as { student_id: string; missed: boolean; completed_at: string | null }[]) {
    const rows = byChild.get(row.student_id) ?? [];
    rows.push({ missed: row.missed, completed_at: row.completed_at });
    byChild.set(row.student_id, rows);
  }
  return new Map(childIds.map((id) => [id, planProgress(byChild.get(id) ?? [])]));
}
