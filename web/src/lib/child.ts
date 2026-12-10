import { z } from 'zod';

import { normalizeUsername } from '@/lib/auth';
import { tr } from '@/strings/tr';

/**
 * Çocuk hesabı ekleme doğrulaması (saf yardımcılar). Aynı kurallar veritabanında yeniden denetlenir
 * (`public.create_child_account`, `students.username` kısıtı ve `profiles_student_nickname_check`); buradaki
 * doğrulama yalnızca kullanıcıya erken ve anlaşılır geri bildirim verir.
 */

/** Veritabanının rumuzda kabul ettiği harfler: temel Latin ve Türkçe harfler (ç, ğ, ı, İ, ö, ş, ü, â, î, û). */
const NICKNAME_LETTERS = 'A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû';

/**
 * Rumuz: yalnızca harf, harf grupları arasında tek boşluk, kesme işareti ya da tire; 1–30 karakter. Gerçek ad,
 * rakam ya da iletişim bilgisi yazılamaz. Veritabanındaki kuralla birebir aynıdır
 * (supabase/migrations/20261211000000_student_nickname_check.sql ve create_child_account); birini değiştirirken
 * ötekini de değiştirin. Başka alfabelerin harfleri (é, ñ, ä…) burada reddedilir, yoksa veritabanı reddederdi.
 */
const NICKNAME_PATTERN = new RegExp(`^[${NICKNAME_LETTERS}]+(?:[ '’-][${NICKNAME_LETTERS}]+)*$`);
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/;

export const childSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(1, tr.child.errors.nicknameRequired)
    .max(30, tr.child.errors.nicknameInvalid)
    .regex(NICKNAME_PATTERN, tr.child.errors.nicknameInvalid),
  grade: z.coerce
    .number(tr.child.errors.gradeInvalid)
    .int(tr.child.errors.gradeInvalid)
    .min(8, tr.child.errors.gradeInvalid)
    .max(8, tr.child.errors.gradeInvalid),
  username: z
    .string()
    .transform(normalizeUsername)
    .pipe(z.string().min(1, tr.child.errors.usernameRequired).regex(USERNAME_PATTERN, tr.child.errors.usernameInvalid)),
  password: z
    .string()
    .min(10, tr.signup.errors.passwordShort)
    .max(200, tr.auth.errors.invalid)
    .refine((value) => /\p{L}/u.test(value) && /\d/.test(value), tr.signup.errors.passwordWeak),
  /** Açık rıza (AR-1): yalnızca açıkça "verdi" gelirse devam edilir. Önceden seçili değildir. */
  consent: z.literal('verdi', tr.child.errors.consentRequired),
});

const FIELD_KEYS = ['nickname', 'grade', 'username', 'password', 'consent'] as const;
export type ChildFieldErrors = Partial<Record<(typeof FIELD_KEYS)[number], string>>;

export function childFieldErrors(error: z.ZodError): ChildFieldErrors {
  const result: ChildFieldErrors = {};
  for (const issue of error.issues) {
    const known = FIELD_KEYS.find((candidate) => candidate === issue.path[0]);
    if (known) result[known] ??= issue.message;
  }
  return result;
}
