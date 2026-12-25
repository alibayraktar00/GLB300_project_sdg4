import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

/** Adımların gerçekleşme sırası. */
let steps: string[];
const deletePhotos = vi.fn();
const rpc = vi.fn();
const signOut = vi.fn();
const eq = vi.fn();
const from = vi.fn(() => ({ select: () => ({ eq }) }));

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock('@/server/session', () => ({ requireRole: vi.fn(async () => ({ id: 'veli-1', role: 'veli' })) }));
vi.mock('@/server/question-photos', () => ({
  deleteStudentPhotos: (_client: unknown, id: string) => deletePhotos(id),
}));
vi.mock('@/server/supabase', () => ({
  createSupabaseServerClient: vi.fn(async () => ({ from, rpc, auth: { signOut } })),
  setRememberChoice: vi.fn(async (value: boolean) => {
    steps.push(`remember:${value}`);
  }),
}));

const { deleteChildAccount, deleteParentAccount } = await import('./actions');
const { requireRole } = await import('@/server/session');

const errors = tr.accountDeletion.errors;
const C1 = '22222222-2222-2222-2222-222222222222';
const C2 = '88888888-8888-8888-8888-888888888888';

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  steps = [];
  deletePhotos.mockImplementation(async (id: string) => {
    steps.push(`photos:${id}`);
    return true;
  });
  rpc.mockImplementation(async (name: string) => {
    steps.push(`rpc:${name}`);
    return { error: null };
  });
  signOut.mockImplementation(async () => {
    steps.push('signOut');
    return { error: null };
  });
  eq.mockResolvedValue({ data: [{ profile_id: C1 }, { profile_id: C2 }], error: null });
});

describe('çocuğun hesabını silme', () => {
  const valid = { child: C1, confirm: 'SİL' };

  it('önce fotoğrafları, sonra hesabı siler ve panele döner', async () => {
    await expect(deleteChildAccount(null, form(valid))).rejects.toThrow('REDIRECT /veli/panel?silindi=1');
    expect(requireRole).toHaveBeenCalledWith('veli');
    expect(steps).toEqual([`photos:${C1}`, 'rpc:delete_child_account']);
    expect(rpc).toHaveBeenCalledWith('delete_child_account', { p_child: C1 });
  });

  it('fotoğraflar silinemezse durur: hesap silinmez, hata gösterilir', async () => {
    deletePhotos.mockResolvedValue(false);
    await expect(deleteChildAccount(null, form(valid))).resolves.toEqual({ formError: errors.photos });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('fotoğraf silme beklenmedik biçimde kesilirse de hesap silinmez', async () => {
    deletePhotos.mockRejectedValue(new Error('ağ'));
    await expect(deleteChildAccount(null, form(valid))).resolves.toEqual({ formError: errors.unavailable });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('SİL yazılmadıysa ya da kimlik geçersizse hiçbir şey yapmaz', async () => {
    await expect(deleteChildAccount(null, form({ child: C1, confirm: 'evet' }))).resolves.toEqual({
      confirmError: errors.confirm,
    });
    await expect(deleteChildAccount(null, form({ child: '../x', confirm: 'SİL' }))).resolves.toEqual({
      formError: errors.unavailable,
    });
    expect(steps).toEqual([]);
  });

  it('veritabanı hatasını doğru anlatır', async () => {
    rpc.mockResolvedValue({ error: { message: 'YETKI_YOK' } });
    await expect(deleteChildAccount(null, form(valid))).resolves.toEqual({ formError: errors.account });
    rpc.mockResolvedValue({ error: { message: 'FOTOGRAF_VAR' } });
    await expect(deleteChildAccount(null, form(valid))).resolves.toEqual({ formError: errors.photos });
  });
});

describe('veli hesabını silme', () => {
  const valid = { confirm: 'SİL' };

  it('bütün çocukların fotoğrafları, sonra hesaplar, sonra çıkış; ana sayfaya döner', async () => {
    await expect(deleteParentAccount(null, form(valid))).rejects.toThrow('REDIRECT /?hesap=silindi');
    expect(eq).toHaveBeenCalledWith('parent_id', 'veli-1');
    expect(steps).toEqual([
      `photos:${C1}`,
      `photos:${C2}`,
      'rpc:delete_my_parent_account',
      'signOut',
      'remember:false',
    ]);
  });

  it('bir çocuğun fotoğrafları silinemezse durur: hiçbir hesap silinmez, oturum açık kalır', async () => {
    deletePhotos.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await expect(deleteParentAccount(null, form(valid))).resolves.toEqual({ formError: errors.photos });
    expect(rpc).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it('çocuk listesi okunamazsa ya da SİL yazılmadıysa hiçbir şey silmez', async () => {
    await expect(deleteParentAccount(null, form({ confirm: '' }))).resolves.toEqual({ confirmError: errors.confirm });
    eq.mockResolvedValue({ data: null, error: { message: 'ağ' } });
    await expect(deleteParentAccount(null, form(valid))).resolves.toEqual({ formError: errors.unavailable });
    expect(steps).toEqual([]);
  });

  it('hesap silinemezse oturum kapatılmaz', async () => {
    rpc.mockResolvedValue({ error: { message: 'ağ' } });
    await expect(deleteParentAccount(null, form(valid))).resolves.toEqual({ formError: errors.account });
    expect(signOut).not.toHaveBeenCalled();
  });

  it('silmeden sonra çıkış hata verse de sonuç "silindi"dir', async () => {
    signOut.mockRejectedValue(new Error('ağ'));
    await expect(deleteParentAccount(null, form(valid))).rejects.toThrow('REDIRECT /?hesap=silindi');
  });
});
