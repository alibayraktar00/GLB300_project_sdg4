'use server';

import { redirect } from 'next/navigation';

import { childFieldErrors, childSchema, type ChildFieldErrors } from '@/lib/child';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

export type AddChildState = { fieldErrors?: ChildFieldErrors; formError?: string } | null;

/** Veritabanı işlevinin hata adı → kullanıcıya gösterilecek durum. */
function errorState(message: string): AddChildState {
  if (message.includes('KULLANICI_ADI_ALINMIS')) return { fieldErrors: { username: tr.child.errors.usernameTaken } };
  if (message.includes('KULLANICI_ADI_GECERSIZ')) return { fieldErrors: { username: tr.child.errors.usernameInvalid } };
  if (message.includes('RUMUZ_GECERSIZ')) return { fieldErrors: { nickname: tr.child.errors.nicknameInvalid } };
  if (message.includes('SIFRE_ZAYIF')) return { fieldErrors: { password: tr.signup.errors.passwordWeak } };
  if (message.includes('COCUK_SINIRI')) return { formError: tr.child.errors.limit };
  return { formError: tr.child.errors.unavailable };
}

/**
 * Çocuk hesabı ekler. Hesabı veritabanındaki `create_child_account` işlevi açar (yalnızca aktif veli çağırabilir):
 * giriş hesabı, öğrenci profili ve veli bağı tek işlemde oluşur. Burada yalnızca erken doğrulama yapılır; asıl
 * denetim (rol, kullanıcı adı, şifre, çocuk sınırı) veritabanındadır. Web uygulamasına gizli anahtar gerekmez.
 */
export async function addChild(_previous: AddChildState, formData: FormData): Promise<AddChildState> {
  await requireRole('veli');

  const parsed = childSchema.safeParse({
    nickname: formData.get('nickname'),
    grade: formData.get('grade'),
    username: formData.get('username'),
    password: formData.get('password'),
    consent: formData.get('consent'),
  });
  if (!parsed.success) return { fieldErrors: childFieldErrors(parsed.error) };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc('create_child_account', {
      p_username: parsed.data.username,
      p_password: parsed.data.password,
      p_display_name: parsed.data.nickname,
    });
    if (error) return errorState(error.message);
  } catch {
    return { formError: tr.child.errors.unavailable };
  }
  redirect('/veli/panel?eklendi=1');
}
