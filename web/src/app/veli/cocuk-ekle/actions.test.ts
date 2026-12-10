import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CONSENT_TEXT_VERSION } from '@/lib/consent';
import { tr } from '@/strings/tr';

const rpc = vi.fn();
const redirect = vi.fn();

vi.mock('next/navigation', () => ({ redirect: (...args: unknown[]) => redirect(...args) }));
vi.mock('@/server/session', () => ({ requireRole: vi.fn(async () => ({ id: 'veli-1', role: 'veli' })) }));
vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: vi.fn(async () => ({ rpc })) }));

const { addChild } = await import('./actions');

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const valid = { nickname: 'Küçük Ayı', grade: '8', username: 'Ahmet.K', password: 'sifre12345', consent: 'verdi' };

describe('çocuk hesabı ekleme eylemi', () => {
  beforeEach(() => {
    rpc.mockReset();
    redirect.mockReset();
  });

  it('geçerli bilgilerle veritabanı işlevini çağırır ve panele döner', async () => {
    rpc.mockResolvedValue({ error: null });
    await addChild(null, form(valid));
    expect(rpc).toHaveBeenCalledWith('create_child_account', {
      p_username: 'ahmet.k',
      p_password: 'sifre12345',
      p_display_name: 'Küçük Ayı',
      p_consent_version: CONSENT_TEXT_VERSION,
    });
    expect(redirect).toHaveBeenCalledWith('/veli/panel?eklendi=1');
  });

  it('açık rıza verilmeden veritabanına gidilmez', async () => {
    const state = await addChild(null, form({ ...valid, consent: 'vermedi' }));
    expect(state?.fieldErrors?.consent).toBe(tr.child.errors.consentRequired);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('alınmış kullanıcı adı alanın altında gösterilir', async () => {
    rpc.mockResolvedValue({ error: { message: 'KULLANICI_ADI_ALINMIS' } });
    const state = await addChild(null, form(valid));
    expect(state).toEqual({ fieldErrors: { username: tr.child.errors.usernameTaken } });
    expect(redirect).not.toHaveBeenCalled();
  });

  it('çocuk sınırı genel hata olarak gösterilir', async () => {
    rpc.mockResolvedValue({ error: { message: 'COCUK_SINIRI' } });
    expect(await addChild(null, form(valid))).toEqual({ formError: tr.child.errors.limit });
  });

  it('veritabanı rıza sürümünü reddederse (RIZA_YOK) genel hata gösterilir, hesap açılmış gibi davranılmaz', async () => {
    rpc.mockResolvedValue({ error: { message: 'RIZA_YOK' } });
    expect(await addChild(null, form(valid))).toEqual({ formError: tr.child.errors.unavailable });
    expect(redirect).not.toHaveBeenCalled();
  });

  it('bilinmeyen hata ayrıntı sızdırmaz', async () => {
    rpc.mockResolvedValue({ error: { message: 'connection refused at 10.0.0.1' } });
    expect(await addChild(null, form(valid))).toEqual({ formError: tr.child.errors.unavailable });
  });
});
