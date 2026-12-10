'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { CONSENT_TEXT_VERSION } from '@/lib/consent';
import { guardianSignupSchema, signupFieldErrors, type SignupFieldErrors } from '@/lib/signup';
import { createSupabaseServerClient, setRememberChoice } from '@/server/supabase';
import { tr } from '@/strings/tr';

/** Hata sonrası formda kalacak değerler (şifre geri gönderilmez). */
export type SignupValues = { name: string; email: string; readNotice: boolean; readTerms: boolean };

export type SignupState =
  | { phase: 'form'; values?: SignupValues; fieldErrors?: SignupFieldErrors; formError?: string }
  | { phase: 'check-email'; email: string }
  | null;

/** E-postadaki doğrulama bağlantısının döneceği adres (bu sitenin /auth/onay sayfası). */
async function confirmUrl(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get('x-forwarded-host') ?? headerList.get('host') ?? 'localhost:3000';
  const protocol = headerList.get('x-forwarded-proto') ?? (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https');
  return `${protocol}://${host}/auth/onay`;
}

/**
 * Veli hesabı açar. Rol, ad ve onay metni sürümü kayıt tetikleyicisine (private.handle_new_user) meta veri olarak
 * gider; profil ve velinin iki onay kaydı (aydınlatma metni, kullanım koşulları) veritabanında oluşur. Sürüm
 * gönderilmezse veritabanı kaydı reddeder. Supabase e-posta doğrulaması isterse kullanıcıya "e-postanı kontrol et" denir; istemezse
 * doğrudan veli paneline geçilir. Hesap zaten varsa da aynı yanıt döner (hesap var mı yok mu sızdırılmaz).
 */
export async function registerGuardian(_previous: SignupState, formData: FormData): Promise<SignupState> {
  const values: SignupValues = {
    name: String(formData.get('name') ?? ''),
    email: String(formData.get('email') ?? ''),
    readNotice: formData.get('readNotice') === 'on',
    readTerms: formData.get('readTerms') === 'on',
  };
  const parsed = guardianSignupSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
    readNotice: formData.get('readNotice'),
    readTerms: formData.get('readTerms'),
  });
  if (!parsed.success) return { phase: 'form', values, fieldErrors: signupFieldErrors(parsed.error) };

  let signedIn = false;
  try {
    const supabase = await createSupabaseServerClient({ remember: false });
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { role: 'veli', display_name: parsed.data.name, consent_version: CONSENT_TEXT_VERSION },
        emailRedirectTo: await confirmUrl(),
      },
    });
    // Supabase adresi kabul etmezse (ör. ayrılmış alan adı) bu alanın hatası olarak gösterilir.
    if (error?.code === 'email_address_invalid') {
      return { phase: 'form', values, fieldErrors: { email: tr.auth.errors.emailInvalid } };
    }
    if (error) return { phase: 'form', values, formError: tr.signup.errors.unavailable };
    signedIn = Boolean(data.session);
    if (signedIn) await setRememberChoice(false);
  } catch {
    return { phase: 'form', values, formError: tr.signup.errors.unavailable };
  }
  // redirect() bir istisna fırlatır; try/catch dışında çağrılmalı.
  if (signedIn) redirect('/veli/panel');
  return { phase: 'check-email', email: parsed.data.email };
}
