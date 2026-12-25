'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { parseTopicId, parseTopicIds } from '@/lib/catch-up-plan';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';

const PLAN_PATH = '/ogrenci/plan';
/** 1. adım (ünite seçimi) ve hata kodu sayfa adresinde taşınır; formlar JavaScript olmadan da çalışır. */
const CHOOSE_PATH = `${PLAN_PATH}?adim=konular`;

/**
 * 1. adım: öğrencinin işaretlediği üniteler plana girer (missed = true), işaretlenmeyenler plandan çıkar
 * (missed = false). Satır silinmez; ünite yeniden eklenirse "Bitirdim" bilgisi korunur. Yetki RLS'tedir: öğrenci
 * yalnızca kendi satırlarını yazabilir.
 */
export async function saveMissedTopics(formData: FormData): Promise<void> {
  const user = await requireRole('ogrenci');
  const ids = parseTopicIds(formData.getAll('topic'));
  if (ids.length === 0) redirect(`${CHOOSE_PATH}&hata=secim`);

  let saved = false;
  try {
    const supabase = await createSupabaseServerClient();
    const { error: upsertError } = await supabase
      .from('topic_progress')
      .upsert(
        ids.map((topic_id) => ({ student_id: user.id, topic_id, missed: true })),
        { onConflict: 'student_id,topic_id' },
      );
    if (!upsertError) {
      const { error } = await supabase
        .from('topic_progress')
        .update({ missed: false })
        .eq('student_id', user.id)
        .not('topic_id', 'in', `(${ids.join(',')})`);
      saved = !error;
    }
  } catch {
    saved = false;
  }
  if (!saved) redirect(`${CHOOSE_PATH}&hata=kayit`);

  revalidatePath(PLAN_PATH);
  redirect(PLAN_PATH);
}

/**
 * 2. adım: "Bitirdim" düğmesi. `done=1` üniteyi bitmiş, `done=0` bitmemiş yapar. Yalnızca plandaki üniteler
 * değişir. Başarıda yönlendirme yapılmaz: sayfa yerinde yenilenir, odak düğmede kalır.
 */
export async function setTopicDone(formData: FormData): Promise<void> {
  const user = await requireRole('ogrenci');
  const topicId = parseTopicId(formData.get('topic'));
  const done = formData.get('done') === '1';

  let saved = false;
  if (topicId !== null) {
    try {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase
        .from('topic_progress')
        .update({ completed_at: done ? new Date().toISOString() : null })
        .eq('student_id', user.id)
        .eq('topic_id', topicId)
        .eq('missed', true);
      saved = !error;
    } catch {
      saved = false;
    }
  }
  if (!saved) redirect(`${PLAN_PATH}?hata=kayit`);

  revalidatePath(PLAN_PATH);
}
