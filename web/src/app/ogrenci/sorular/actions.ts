'use server';

import { randomUUID } from 'node:crypto';

import { revalidatePath } from 'next/cache';

import { checkNote, checkPhoto } from '@/lib/question-photo';
import { QUESTION_PHOTO_BUCKET } from '@/server/questions';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

export type SendQuestionState = {
  fieldErrors?: { photo?: string; note?: string };
  formError?: string;
  sent?: boolean;
} | null;

/**
 * Öğrencinin sorusunu gönderir: fotoğraf öğrencinin kendi klasörüne (`<kimlik>/<rastgele ad>`) yüklenir, sonra
 * soru satırı eklenir. Dosyanın özgün adı kullanılmaz (adında kişisel bilgi olabilir). Yetki RLS ve Storage
 * kurallarındadır; burada yalnızca erken doğrulama yapılır.
 */
export async function sendQuestion(_previous: SendQuestionState, formData: FormData): Promise<SendQuestionState> {
  const user = await requireRole('ogrenci');

  const photo = formData.get('photo');
  const [photoCheck, noteCheck] = [await checkPhoto(photo), checkNote(formData.get('note'))];
  if (!photoCheck.ok || !noteCheck.ok) {
    return {
      fieldErrors: {
        ...(photoCheck.ok ? {} : { photo: photoCheck.error }),
        ...(noteCheck.ok ? {} : { note: noteCheck.error }),
      },
    };
  }

  const unavailable = { formError: tr.studentQuestions.errors.unavailable };
  try {
    const supabase = await createSupabaseServerClient();
    const path = `${user.id}/${randomUUID()}.${photoCheck.extension}`;
    const { error: uploadError } = await supabase.storage
      .from(QUESTION_PHOTO_BUCKET)
      .upload(path, photo as Blob, { contentType: photoCheck.type, upsert: false });
    if (uploadError) return unavailable;

    const { error } = await supabase
      .from('questions')
      .insert({ student_id: user.id, photo_path: path, note: noteCheck.note });
    if (error) return unavailable;
  } catch {
    return unavailable;
  }

  revalidatePath('/ogrenci/sorular');
  return { sent: true };
}
