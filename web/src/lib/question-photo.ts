import { tr } from '@/strings/tr';

/**
 * Soru fotoğrafı ve notu doğrulaması (saf yardımcılar), sunucudaki ikinci savunma hattı. Tarayıcı fotoğrafı zaten
 * en çok 1600 px'lik EXIF'siz bir JPEG'e çevirir (src/lib/photo-reencode.ts); bu denetimler formu atlayan isteklere
 * karşıdır. Kova da yalnızca JPEG/PNG/WebP kabul eder (supabase/migrations/20261213000000_questions.sql, en çok
 * 5 MB); uygulamanın sınırı daha düşüktür. Not sınırı (500 karakter) veritabanındakiyle aynıdır. Kova yalnızca
 * bildirilen türe bakar; burada dosyanın ilk baytları da denetlenir, uzantısı değiştirilmiş başka bir dosya kabul
 * edilmez.
 */

/**
 * Sunucunun kabul ettiği en büyük fotoğraf. Server Action istek sınırı 4 MB'dir (next.config.ts); not ve
 * multipart payı için yer bırakılır. Yeniden kodlanmış bir fotoğraf genellikle 1 MB'ın altındadır.
 */
export const MAX_PHOTO_BYTES = 3.5 * 1024 * 1024;
export const MAX_NOTE_LENGTH = 500;

export const PHOTO_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

export type PhotoType = keyof typeof PHOTO_TYPES;

/** Dosya girişinin `accept` değeri. */
export const PHOTO_ACCEPT = Object.keys(PHOTO_TYPES).join(',');

function isPhotoType(value: string): value is PhotoType {
  return Object.hasOwn(PHOTO_TYPES, value);
}

/** Dosyanın ilk baytlarına göre gerçek türü; tanınmazsa null. */
export function sniffPhotoType(head: Uint8Array): PhotoType | null {
  const starts = (bytes: number[], offset = 0) => bytes.every((byte, index) => head[offset + index] === byte);
  if (starts([0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  // "RIFF" .... "WEBP"
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp';
  return null;
}

export type PhotoCheck = { ok: true; type: PhotoType; extension: string } | { ok: false; error: string };

/** Fotoğrafı denetler: seçilmiş mi, boyutu, bildirilen türü ve içeriğin gerçekten o tür olup olmadığı. */
export async function checkPhoto(value: FormDataEntryValue | null): Promise<PhotoCheck> {
  const errors = tr.studentQuestions.errors;
  if (!(value instanceof Blob) || value.size === 0) return { ok: false, error: errors.photoRequired };
  if (value.size > MAX_PHOTO_BYTES) return { ok: false, error: errors.photoTooLarge };
  if (!isPhotoType(value.type)) return { ok: false, error: errors.photoType };
  const head = new Uint8Array(await value.slice(0, 12).arrayBuffer());
  if (sniffPhotoType(head) !== value.type) return { ok: false, error: errors.photoType };
  return { ok: true, type: value.type, extension: PHOTO_TYPES[value.type] };
}

export type NoteCheck = { ok: true; note: string | null } | { ok: false; error: string };

/** Not isteğe bağlıdır; boşluklar kırpılır, boşsa null. */
export function checkNote(value: FormDataEntryValue | null): NoteCheck {
  const note = typeof value === 'string' ? value.trim() : '';
  // Veritabanı karakter sayar (char_length); emoji gibi iki birimlik karakterler de bir sayılır.
  if (Array.from(note).length > MAX_NOTE_LENGTH) return { ok: false, error: tr.studentQuestions.errors.noteTooLong };
  return { ok: true, note: note === '' ? null : note };
}
