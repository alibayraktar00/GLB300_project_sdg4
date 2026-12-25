import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

import { QUESTION_PHOTO_BUCKET } from './questions';

/** Storage'dan bir seferde istenen ve silinen dosya sayısı. */
export const PHOTO_PAGE_SIZE = 100;

/** Klasördeki (alt klasörler dahil) bütün dosyaların yolları, sayfa sayfa okunur. Okunamazsa null. */
async function listFiles(supabase: SupabaseClient, folder: string): Promise<string[] | null> {
  const bucket = supabase.storage.from(QUESTION_PHOTO_BUCKET);
  const paths: string[] = [];
  for (let offset = 0; ; offset += PHOTO_PAGE_SIZE) {
    const { data, error } = await bucket.list(folder, { limit: PHOTO_PAGE_SIZE, offset });
    if (error || !data) return null;
    for (const entry of data) {
      const path = `${folder}/${entry.name}`;
      // Storage alt klasörleri id'siz satır olarak verir. Uygulama alt klasör açmaz; panelden açılmış olabilir.
      if (entry.id !== null) {
        paths.push(path);
        continue;
      }
      const nested = await listFiles(supabase, path);
      if (nested === null) return null;
      paths.push(...nested);
    }
    if (data.length < PHOTO_PAGE_SIZE) return paths;
  }
}

/**
 * Öğrencinin klasöründeki BÜTÜN dosyaları Storage API ile siler; `questions` tablosuna bakılmadığı için hiçbir
 * soruya bağlı olmayan dosyalar da gider. Yetki oturumdaki velinindir (RLS: yalnızca kendi çocuğunun klasörü).
 *
 * `remove` yetki yetmeyen dosyayı hata vermeden atlar; bu yüzden sonunda klasör yeniden okunur. Yalnızca klasörün
 * boşaldığı görülürse true döner.
 */
export async function deleteStudentPhotos(supabase: SupabaseClient, studentId: string): Promise<boolean> {
  const paths = await listFiles(supabase, studentId);
  if (paths === null) return false;
  if (paths.length === 0) return true;

  for (let start = 0; start < paths.length; start += PHOTO_PAGE_SIZE) {
    const { error } = await supabase.storage
      .from(QUESTION_PHOTO_BUCKET)
      .remove(paths.slice(start, start + PHOTO_PAGE_SIZE));
    if (error) return false;
  }
  const left = await listFiles(supabase, studentId);
  return left !== null && left.length === 0;
}
