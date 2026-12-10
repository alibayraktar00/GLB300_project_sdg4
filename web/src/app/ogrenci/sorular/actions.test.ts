import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

const upload = vi.fn();
const insert = vi.fn();
const storageFrom = vi.fn(() => ({ upload }));
const from = vi.fn(() => ({ insert }));
const revalidatePath = vi.fn();

vi.mock('next/cache', () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock('@/server/session', () => ({ requireRole: vi.fn(async () => ({ id: 'ogr-1', role: 'ogrenci' })) }));
vi.mock('@/server/supabase', () => ({
  createSupabaseServerClient: vi.fn(async () => ({ from, storage: { from: storageFrom } })),
}));

const { sendQuestion } = await import('./actions');
const { requireRole } = await import('@/server/session');

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const errors = tr.studentQuestions.errors;

function form(fields: { photo?: File; note?: string }): FormData {
  const data = new FormData();
  if (fields.photo) data.set('photo', fields.photo);
  if (fields.note !== undefined) data.set('note', fields.note);
  return data;
}

const photo = () => new File([JPEG], 'Elif Yılmaz okul.jpg', { type: 'image/jpeg' });

describe('soru gönderme eylemi', () => {
  beforeEach(() => {
    upload.mockReset().mockResolvedValue({ error: null });
    insert.mockReset().mockResolvedValue({ error: null });
    revalidatePath.mockReset();
  });

  it('yalnızca öğrenci rolüne açıktır', async () => {
    await sendQuestion(null, form({ photo: photo() }));
    expect(requireRole).toHaveBeenCalledWith('ogrenci');
  });

  it('fotoğrafı öğrencinin klasörüne rastgele adla yükler, sonra soruyu ekler', async () => {
    const state = await sendQuestion(null, form({ photo: photo(), note: '  2. adımda takıldım ' }));
    expect(state).toEqual({ sent: true });

    expect(storageFrom).toHaveBeenCalledWith('soru-fotograflari');
    const [path, body, options] = upload.mock.calls[0] as [string, Blob, object];
    // Özgün dosya adı (kişisel bilgi içerebilir) kullanılmaz.
    expect(path).toMatch(/^ogr-1\/[0-9a-f-]{36}\.jpg$/);
    expect(path).not.toContain('Elif');
    expect(body.size).toBe(JPEG.length);
    expect(options).toEqual({ contentType: 'image/jpeg', upsert: false });

    expect(from).toHaveBeenCalledWith('questions');
    expect(insert).toHaveBeenCalledWith({ student_id: 'ogr-1', photo_path: path, note: '2. adımda takıldım' });
    expect(revalidatePath).toHaveBeenCalledWith('/ogrenci/sorular');
  });

  it('boş not null olarak kaydedilir', async () => {
    await sendQuestion(null, form({ photo: photo(), note: '   ' }));
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ note: null }));
  });

  it('fotoğraf yoksa ya da not uzunsa hiçbir şey yüklenmez', async () => {
    const state = await sendQuestion(null, form({ note: 'a'.repeat(501) }));
    expect(state).toEqual({ fieldErrors: { photo: errors.photoRequired, note: errors.noteTooLong } });
    expect(upload).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it('türü uyuşmayan dosya yüklenmez', async () => {
    const fake = new File([new TextEncoder().encode('<svg></svg>')], 'x.jpg', { type: 'image/jpeg' });
    const state = await sendQuestion(null, form({ photo: fake }));
    expect(state).toEqual({ fieldErrors: { photo: errors.photoType } });
    expect(upload).not.toHaveBeenCalled();
  });

  it('yükleme başarısızsa soru eklenmez ve genel hata gösterilir', async () => {
    upload.mockResolvedValue({ error: { message: 'mime type not supported' } });
    const state = await sendQuestion(null, form({ photo: photo() }));
    expect(state).toEqual({ formError: errors.unavailable });
    expect(insert).not.toHaveBeenCalled();
  });

  it('soru eklenemezse ya da istemci kurulamazsa genel hata gösterilir', async () => {
    insert.mockResolvedValue({ error: { message: 'new row violates row-level security policy' } });
    await expect(sendQuestion(null, form({ photo: photo() }))).resolves.toEqual({ formError: errors.unavailable });

    upload.mockRejectedValue(new Error('ağ yok'));
    await expect(sendQuestion(null, form({ photo: photo() }))).resolves.toEqual({ formError: errors.unavailable });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
