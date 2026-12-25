import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

const insert = vi.fn();
const update = vi.fn();
const eq = vi.fn();
const lte = vi.fn();
const from = vi.fn(() => ({ insert, update }));
const revalidatePath = vi.fn();
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`);
});

vi.mock('next/cache', () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => redirect(url) }));
vi.mock('@/server/session', () => ({ requireRole: vi.fn(async () => ({ id: 'gon-1', role: 'gonullu' })) }));
vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: vi.fn(async () => ({ from })) }));

const { addSession, setSessionStatus } = await import('./actions');
const { requireRole } = await import('@/server/session');

const errors = tr.tutorSessions.errors;
const STUDENT = '22222222-2222-2222-2222-222222222222';
const SESSION = 'd0000000-0000-0000-0000-000000000001';
const valid = { student: STUDENT, date: '2026-12-28', time: '15:30', duration: '45', link: 'https://zoom.us/j/1' };

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-25T09:00:00Z'));
  insert.mockResolvedValue({ error: null });
  update.mockReturnValue({ eq });
  eq.mockReturnValue({ lte });
  lte.mockResolvedValue({ error: null });
});

afterEach(() => vi.useRealTimers());

describe('ders ekleme', () => {
  it('yalnızca gönüllü rolüne açıktır', async () => {
    await addSession(null, form(valid));
    expect(requireRole).toHaveBeenCalledWith('gonullu');
  });

  it('dersi Türkiye saatiyle ekler; gönüllü ve durum veritabanı varsayılanıdır', async () => {
    await expect(addSession(null, form(valid))).resolves.toEqual({ sent: true });
    expect(from).toHaveBeenCalledWith('sessions');
    expect(insert).toHaveBeenCalledWith({
      student_id: STUDENT,
      starts_at: '2026-12-28T12:30:00.000Z',
      duration_minutes: 45,
      meeting_url: 'https://zoom.us/j/1',
    });
    expect(revalidatePath).toHaveBeenCalledWith('/gonullu/dersler');
  });

  it('hatalı alanlarda veritabanına gitmez; hatalar ve yazılanlar geri döner', async () => {
    const state = await addSession(null, form({ ...valid, link: 'https://ornek.com/ders', duration: '120' }));
    expect(state).toEqual({
      fieldErrors: { link: errors.linkInvalid, duration: errors.durationInvalid },
      values: { ...valid, link: 'https://ornek.com/ders', duration: '120' },
    });
    expect(insert).not.toHaveBeenCalled();
  });

  it('atanmamış öğrenci (RLS) ve diğer hatalar ayrı mesaj verir', async () => {
    insert.mockResolvedValue({ error: { code: '42501' } });
    await expect(addSession(null, form(valid))).resolves.toMatchObject({ formError: errors.notAllowed });
    insert.mockResolvedValue({ error: { code: '500' } });
    await expect(addSession(null, form(valid))).resolves.toMatchObject({ formError: errors.unavailable });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe('ders durumu', () => {
  it('başlamış dersin yalnızca durumunu değiştirir', async () => {
    await setSessionStatus(form({ session: SESSION, status: 'yapildi' }));
    expect(requireRole).toHaveBeenCalledWith('gonullu');
    expect(update).toHaveBeenCalledWith({ status: 'yapildi' });
    expect(eq).toHaveBeenCalledWith('id', SESSION);
    expect(lte).toHaveBeenCalledWith('starts_at', '2026-12-25T09:00:00.000Z');
    expect(revalidatePath).toHaveBeenCalledWith('/gonullu/dersler');
    expect(redirect).not.toHaveBeenCalled();
  });

  it('geçersiz durum ya da kimlikte veritabanına gitmez ve hata koduyla döner', async () => {
    for (const fields of [
      { session: SESSION, status: 'planlandi' },
      { session: SESSION, status: 'iptal' },
      { session: 'x', status: 'yapildi' },
    ]) {
      await expect(setSessionStatus(form(fields))).rejects.toThrow('REDIRECT /gonullu/dersler?hata=durum');
    }
    expect(update).not.toHaveBeenCalled();
  });

  it('kayıt hatasında hata koduyla döner', async () => {
    lte.mockResolvedValue({ error: { code: '42501' } });
    await expect(setSessionStatus(form({ session: SESSION, status: 'yapilmadi' }))).rejects.toThrow('hata=durum');
  });
});
