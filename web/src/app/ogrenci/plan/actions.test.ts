import { beforeEach, describe, expect, it, vi } from 'vitest';

const upsert = vi.fn();
const update = vi.fn();
const eq = vi.fn();
const not = vi.fn();
const from = vi.fn(() => ({ upsert, update }));
const revalidatePath = vi.fn();
/** Gerçek `redirect` gibi fırlatır; böylece sonraki satırlar çalışmaz. */
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`);
});

vi.mock('next/cache', () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => redirect(url) }));
vi.mock('@/server/session', () => ({ requireRole: vi.fn(async () => ({ id: 'ogr-1', role: 'ogrenci' })) }));
vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: vi.fn(async () => ({ from })) }));

const { saveMissedTopics, setTopicDone } = await import('./actions');
const { requireRole } = await import('@/server/session');

function form(entries: [string, string][]): FormData {
  const data = new FormData();
  for (const [key, value] of entries) data.append(key, value);
  return data;
}

/** Zincir: update(...).eq(...).eq(...)...; son halka sonucu döndürür. */
function chain(result: { error: unknown }) {
  const link = { eq, not, then: (resolve: (value: unknown) => void) => resolve(result) };
  eq.mockReturnValue(link);
  not.mockReturnValue(link);
  update.mockReturnValue(link);
}

beforeEach(() => {
  vi.clearAllMocks();
  upsert.mockResolvedValue({ error: null });
  chain({ error: null });
});

describe('kaçırılan üniteleri kaydetme (1. adım)', () => {
  it('yalnızca öğrenci rolüne açıktır', async () => {
    await expect(saveMissedTopics(form([['topic', '1']]))).rejects.toThrow('REDIRECT /ogrenci/plan');
    expect(requireRole).toHaveBeenCalledWith('ogrenci');
  });

  it('işaretlenenleri plana alır, işaretlenmeyenleri plandan çıkarır ve plana götürür', async () => {
    await expect(
      saveMissedTopics(form([['topic', '2'], ['topic', '5'], ['topic', 'x'], ['topic', '2']])),
    ).rejects.toThrow('REDIRECT /ogrenci/plan');

    expect(from).toHaveBeenCalledWith('topic_progress');
    // completed_at gönderilmez: ünite yeniden eklenirse "Bitirdim" bilgisi korunur.
    expect(upsert).toHaveBeenCalledWith(
      [
        { student_id: 'ogr-1', topic_id: 2, missed: true },
        { student_id: 'ogr-1', topic_id: 5, missed: true },
      ],
      { onConflict: 'student_id,topic_id' },
    );
    expect(update).toHaveBeenCalledWith({ missed: false });
    expect(eq).toHaveBeenCalledWith('student_id', 'ogr-1');
    expect(not).toHaveBeenCalledWith('topic_id', 'in', '(2,5)');
    expect(revalidatePath).toHaveBeenCalledWith('/ogrenci/plan');
  });

  it('hiç ünite seçilmezse veritabanına gitmeden 1. adıma hata koduyla döner', async () => {
    await expect(saveMissedTopics(form([]))).rejects.toThrow('REDIRECT /ogrenci/plan?adim=konular&hata=secim');
    await expect(saveMissedTopics(form([['topic', '0']]))).rejects.toThrow('hata=secim');
    expect(from).not.toHaveBeenCalled();
  });

  it('kayıt başarısızsa 1. adıma hata koduyla döner', async () => {
    upsert.mockResolvedValue({ error: { message: 'RLS' } });
    await expect(saveMissedTopics(form([['topic', '1']]))).rejects.toThrow(
      'REDIRECT /ogrenci/plan?adim=konular&hata=kayit',
    );
    expect(update).not.toHaveBeenCalled();

    upsert.mockResolvedValue({ error: null });
    chain({ error: { message: 'RLS' } });
    await expect(saveMissedTopics(form([['topic', '1']]))).rejects.toThrow('hata=kayit');
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe('"Bitirdim" (2. adım)', () => {
  it('üniteyi bitmiş yapar; yalnızca öğrencinin plandaki ünitesi değişir', async () => {
    await setTopicDone(form([['topic', '4'], ['done', '1']]));
    expect(requireRole).toHaveBeenCalledWith('ogrenci');
    const [values] = update.mock.calls[0] as [{ completed_at: string }];
    expect(Number.isNaN(Date.parse(values.completed_at))).toBe(false);
    expect(eq.mock.calls).toEqual([
      ['student_id', 'ogr-1'],
      ['topic_id', 4],
      ['missed', true],
    ]);
    expect(revalidatePath).toHaveBeenCalledWith('/ogrenci/plan');
    expect(redirect).not.toHaveBeenCalled();
  });

  it('düğmeye yeniden basılınca bitmedi yapar', async () => {
    await setTopicDone(form([['topic', '4'], ['done', '0']]));
    expect(update).toHaveBeenCalledWith({ completed_at: null });
  });

  it('geçersiz ünite ya da kayıt hatasında plana hata koduyla döner', async () => {
    await expect(setTopicDone(form([['topic', 'abc'], ['done', '1']]))).rejects.toThrow(
      'REDIRECT /ogrenci/plan?hata=kayit',
    );
    expect(from).not.toHaveBeenCalled();

    chain({ error: { message: 'RLS' } });
    await expect(setTopicDone(form([['topic', '4'], ['done', '1']]))).rejects.toThrow('hata=kayit');
  });
});
