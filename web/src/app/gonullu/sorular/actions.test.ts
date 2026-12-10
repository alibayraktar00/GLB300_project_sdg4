import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

const insert = vi.fn();
const from = vi.fn(() => ({ insert }));
const revalidatePath = vi.fn();

vi.mock('next/cache', () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock('@/server/session', () => ({ requireRole: vi.fn(async () => ({ id: 'gon-1', role: 'gonullu' })) }));
vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: vi.fn(async () => ({ from })) }));

const { answerQuestion } = await import('./actions');
const { requireRole } = await import('@/server/session');

const Q = '0b6f9e2a-1c3d-4e5f-8a9b-0c1d2e3f4a5b';
const errors = tr.tutorQuestions.errors;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe('gönüllü cevap eylemi', () => {
  beforeEach(() => {
    insert.mockReset().mockResolvedValue({ error: null });
    revalidatePath.mockReset();
  });

  it('yalnızca gönüllü rolüne açıktır; cevabı yazar alanı olmadan ekler', async () => {
    await expect(answerQuestion(null, form({ question_id: Q, body: ' 1. adım ' }))).resolves.toEqual({ sent: true });
    expect(requireRole).toHaveBeenCalledWith('gonullu');
    expect(from).toHaveBeenCalledWith('answers');
    // Yazar veritabanında oturumdan gelir (tutor_id varsayılanı); istemci göndermez.
    expect(insert).toHaveBeenCalledWith({ question_id: Q, body: '1. adım' });
    expect(revalidatePath).toHaveBeenCalledWith('/gonullu/sorular');
  });

  it('boş cevap veritabanına gitmez', async () => {
    await expect(answerQuestion(null, form({ question_id: Q, body: '  ' }))).resolves.toEqual({
      bodyError: errors.answerRequired,
    });
    expect(insert).not.toHaveBeenCalled();
  });

  it('atanmadığı öğrencinin sorusu (RLS) anlaşılır hata verir', async () => {
    insert.mockResolvedValue({ error: { code: '42501', message: 'new row violates row-level security policy' } });
    await expect(answerQuestion(null, form({ question_id: Q, body: 'cevap' }))).resolves.toEqual({
      formError: errors.notAllowed,
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('başka hatalarda genel hata gösterilir', async () => {
    insert.mockResolvedValue({ error: { code: '08006', message: 'bağlantı yok' } });
    await expect(answerQuestion(null, form({ question_id: Q, body: 'cevap' }))).resolves.toEqual({
      formError: errors.unavailable,
    });
    insert.mockRejectedValue(new Error('ağ yok'));
    await expect(answerQuestion(null, form({ question_id: Q, body: 'cevap' }))).resolves.toEqual({
      formError: errors.unavailable,
    });
  });
});
