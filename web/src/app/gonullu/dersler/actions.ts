'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { checkSessionForm, type SessionField } from '@/lib/session';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

const PAGE_PATH = '/gonullu/dersler';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AddSessionState = {
  fieldErrors?: Partial<Record<SessionField, string>>;
  /** Hata olursa yazılanlar geri döner: React form gönderiminden sonra alanları sıfırlar. */
  values?: Partial<Record<SessionField, string>>;
  formError?: string;
  sent?: boolean;
} | null;

/**
 * Yeni ders ekler. Gönüllü oturumdur (`sessions.tutor_id` varsayılanı); yalnızca kendisine atanmış öğrenciye ders
 * ekleyebilir (RLS). Burada yalnızca erken doğrulama yapılır.
 */
export async function addSession(_previous: AddSessionState, formData: FormData): Promise<AddSessionState> {
  await requireRole('gonullu');
  const errors = tr.tutorSessions.errors;

  const fields: SessionField[] = ['student', 'date', 'time', 'duration', 'link'];
  const values = Object.fromEntries(
    fields.map((name) => {
      const value = formData.get(name);
      return [name, typeof value === 'string' ? value.slice(0, 600) : ''];
    }),
  );
  const checked = checkSessionForm(formData, new Date());
  if (!checked.ok) return { fieldErrors: checked.fieldErrors, values };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('sessions').insert({
      student_id: checked.studentId,
      starts_at: checked.startsAt,
      duration_minutes: checked.duration,
      meeting_url: checked.meetingUrl,
    });
    // 42501: RLS (öğrenci bu gönüllüye atanmamış ya da hesap aktif değil).
    if (error) return { formError: error.code === '42501' ? errors.notAllowed : errors.unavailable, values };
  } catch {
    return { formError: errors.unavailable, values };
  }

  revalidatePath(PAGE_PATH);
  return { sent: true };
}

/**
 * Başlamış bir dersin durumunu "yapildi" ya da "yapilmadi" yapar. Veritabanı gönüllüye yalnızca status sütununu
 * açar. Başarıda yönlendirme yapılmaz: sayfa yerinde yenilenir, odak düğmede kalır.
 */
export async function setSessionStatus(formData: FormData): Promise<void> {
  await requireRole('gonullu');
  const id = formData.get('session');
  const status = formData.get('status');

  let saved = false;
  if (typeof id === 'string' && UUID.test(id) && (status === 'yapildi' || status === 'yapilmadi')) {
    try {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase
        .from('sessions')
        .update({ status })
        .eq('id', id)
        .lte('starts_at', new Date().toISOString());
      saved = !error;
    } catch {
      saved = false;
    }
  }
  if (!saved) redirect(`${PAGE_PATH}?hata=durum`);

  revalidatePath(PAGE_PATH);
}
