import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CONSENT_TEXT_VERSION } from '@/lib/consent';
import { tr } from '@/strings/tr';

const signUp = vi.fn();
const redirect = vi.fn();

vi.mock('next/navigation', () => ({ redirect: (...args: unknown[]) => redirect(...args) }));
vi.mock('next/headers', () => ({ headers: vi.fn(async () => new Headers({ host: 'localhost:3000' })) }));
vi.mock('@/server/supabase', () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { signUp } })),
  setRememberChoice: vi.fn(async () => undefined),
}));

const { registerGuardian } = await import('./actions');

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const valid = { name: 'Ayşe Yılmaz', email: 'veli@example.com', password: 'sifre12345', readNotice: 'on', readTerms: 'on' };

describe('veli kaydı eylemi', () => {
  beforeEach(() => {
    signUp.mockReset();
    redirect.mockReset();
  });

  it('rolü, adı ve onay metni sürümünü kayıt tetikleyicisine meta veri olarak gönderir', async () => {
    signUp.mockResolvedValue({ data: { session: null }, error: null });
    await registerGuardian(null, form(valid));
    expect(signUp).toHaveBeenCalledWith({
      email: 'veli@example.com',
      password: 'sifre12345',
      options: {
        data: { role: 'veli', display_name: 'Ayşe Yılmaz', consent_version: CONSENT_TEXT_VERSION },
        emailRedirectTo: 'http://localhost:3000/auth/onay',
      },
    });
  });

  it('e-posta doğrulaması gerekiyorsa "e-postanı kontrol et" adımına geçer', async () => {
    signUp.mockResolvedValue({ data: { session: null }, error: null });
    expect(await registerGuardian(null, form(valid))).toEqual({ phase: 'check-email', email: 'veli@example.com' });
    expect(redirect).not.toHaveBeenCalled();
  });

  it('doğrulama gerekmiyorsa doğrudan veli paneline gider', async () => {
    signUp.mockResolvedValue({ data: { session: { access_token: 'x' } }, error: null });
    await registerGuardian(null, form(valid));
    expect(redirect).toHaveBeenCalledWith('/veli/panel');
  });

  it('onaylar işaretlenmeden Supabase çağrılmaz', async () => {
    const state = await registerGuardian(null, form({ ...valid, readNotice: '', readTerms: '' }));
    expect(state?.phase).toBe('form');
    expect(signUp).not.toHaveBeenCalled();
  });

  it('Supabase hatası ayrıntı sızdırmaz; yazılanlar (şifre hariç) formda kalır', async () => {
    signUp.mockResolvedValue({ data: { session: null }, error: { message: 'Email rate limit exceeded' } });
    expect(await registerGuardian(null, form(valid))).toEqual({
      phase: 'form',
      values: { name: 'Ayşe Yılmaz', email: 'veli@example.com', readNotice: true, readTerms: true },
      formError: tr.signup.errors.unavailable,
    });
  });

  it('Supabase adresi geçersiz sayarsa e-posta alanında gösterilir', async () => {
    signUp.mockResolvedValue({ data: { session: null }, error: { code: 'email_address_invalid', message: 'invalid' } });
    const state = await registerGuardian(null, form(valid));
    expect(state?.phase === 'form' && state.fieldErrors).toEqual({ email: tr.auth.errors.emailInvalid });
  });
});
