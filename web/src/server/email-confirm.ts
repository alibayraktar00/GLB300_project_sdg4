import 'server-only';

import type { EmailOtpType } from '@supabase/supabase-js';

import { createSupabaseServerClient } from './supabase';

const OTP_TYPES: readonly EmailOtpType[] = ['signup', 'email'];

/**
 * E-postadaki doğrulama bağlantısını doğrular ve oturumu açar. Supabase iki biçimden birini gönderir: `code`
 * (PKCE) ya da `token_hash` + `type`. Başarılıysa true; eksik, geçersiz ya da süresi dolmuşsa false döner.
 */
export async function confirmEmailLink(params: URLSearchParams): Promise<boolean> {
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const type = OTP_TYPES.find((allowed) => allowed === params.get('type'));
  try {
    const supabase = await createSupabaseServerClient({ remember: false });
    if (code) return !(await supabase.auth.exchangeCodeForSession(code)).error;
    if (tokenHash && type) return !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  } catch {
    return false;
  }
  return false;
}
