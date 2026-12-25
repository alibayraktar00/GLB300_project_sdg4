import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteStudentPhotos } from './question-photos';

/** Sahte kova: yollar bir kümede; `list` Storage gibi sayfalar ve alt klasörleri id'siz verir. */
let files: Set<string>;
const list = vi.fn(async (folder: string, { limit, offset }: { limit: number; offset: number }) => {
  const entries = new Map<string, string | null>();
  for (const path of [...files].sort()) {
    if (!path.startsWith(`${folder}/`)) continue;
    const [name, ...rest] = path.slice(folder.length + 1).split('/') as [string, ...string[]];
    entries.set(name, rest.length > 0 ? null : path);
  }
  const data = [...entries].map(([name, id]) => ({ name, id })).slice(offset, offset + limit);
  return { data, error: null } as { data: { name: string; id: string | null }[] | null; error: unknown };
});
const remove = vi.fn(async (paths: string[]) => {
  for (const path of paths) files.delete(path);
  return { data: [], error: null } as { data: unknown; error: unknown };
});
const bucket = vi.fn(() => ({ list, remove }));
const supabase = { storage: { from: bucket } } as unknown as SupabaseClient;

const many = (count: number) => Array.from({ length: count }, (_, i) => `c1/${String(i).padStart(4, '0')}.jpg`);

beforeEach(() => {
  vi.clearAllMocks();
  files = new Set();
});

describe('deleteStudentPhotos', () => {
  it('250 dosyayı sayfa sayfa listeler, hepsini siler; başka çocuğun dosyasına dokunmaz', async () => {
    files = new Set([...many(250), 'c2/baska.jpg']);
    await expect(deleteStudentPhotos(supabase, 'c1')).resolves.toBe(true);
    expect(bucket).toHaveBeenCalledWith('soru-fotograflari');
    expect(list.mock.calls.slice(0, 3).map(([, options]) => options.offset)).toEqual([0, 100, 200]);
    expect(remove.mock.calls.map(([paths]) => paths.length)).toEqual([100, 100, 50]);
    expect([...files]).toEqual(['c2/baska.jpg']);
  });

  it('tam sayfa sınırında (100) da hepsini siler; alt klasördeki dosyalar da gider', async () => {
    files = new Set([...many(100), 'c1/alt/derin.jpg']);
    await expect(deleteStudentPhotos(supabase, 'c1')).resolves.toBe(true);
    expect(files.size).toBe(0);
  });

  it('klasör boşsa silme isteği göndermeden başarılıdır', async () => {
    await expect(deleteStudentPhotos(supabase, 'c1')).resolves.toBe(true);
    expect(remove).not.toHaveBeenCalled();
  });

  it('listeleme ya da silme hata verirse başarısızdır', async () => {
    files = new Set(many(150));
    list.mockResolvedValueOnce({ data: null, error: { message: 'ağ' } });
    await expect(deleteStudentPhotos(supabase, 'c1')).resolves.toBe(false);
    expect(remove).not.toHaveBeenCalled();

    remove.mockResolvedValueOnce({ data: null, error: { message: 'ağ' } });
    await expect(deleteStudentPhotos(supabase, 'c1')).resolves.toBe(false);
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('Storage hata vermeden dosyayı atlarsa (yetki yok) klasör boşalmadığı için başarısızdır', async () => {
    files = new Set(many(2));
    remove.mockResolvedValueOnce({ data: [], error: null });
    await expect(deleteStudentPhotos(supabase, 'c1')).resolves.toBe(false);
  });
});
