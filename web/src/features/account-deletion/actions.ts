'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { isDeletionConfirmed } from '@/lib/account-deletion';
import { deleteStudentPhotos } from '@/server/question-photos';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient, setRememberChoice } from '@/server/supabase';
import { tr } from '@/strings/tr';

export type DeletionState = { confirmError?: string; formError?: string } | null;

const errors = tr.accountDeletion.errors;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** FOTOGRAF_VAR: fotoğraflar silindikten sonra çocuk yeni bir fotoğraf yüklemiş; veritabanı hiçbir şey silmedi. */
function databaseError(message: string): DeletionState {
  return { formError: message.includes('FOTOGRAF_VAR') ? errors.photos : errors.account };
}

/**
 * Bir çocuğun hesabını siler. Sıra önemlidir: önce fotoğraflar (Storage API), sonra hesap. Hesap önce silinseydi
 * velinin fotoğraflar üzerindeki yetkisi kalmazdı. Fotoğraflar silinemezse durulur, hesaba dokunulmaz. Hepsi
 * velinin kendi oturumuyla yapılır; yetkiyi veritabanı denetler (RLS ve `delete_child_account`).
 */
export async function deleteChildAccount(_previous: DeletionState, formData: FormData): Promise<DeletionState> {
  await requireRole('veli');
  if (!isDeletionConfirmed(formData.get('confirm'))) return { confirmError: errors.confirm };
  const child = formData.get('child');
  if (typeof child !== 'string' || !UUID.test(child)) return { formError: errors.unavailable };

  try {
    const supabase = await createSupabaseServerClient();
    if (!(await deleteStudentPhotos(supabase, child))) return { formError: errors.photos };
    const { error } = await supabase.rpc('delete_child_account', { p_child: child });
    if (error) return databaseError(error.message);
  } catch {
    return { formError: errors.unavailable };
  }

  revalidatePath('/veli/panel');
  redirect('/veli/panel?silindi=1');
}

/**
 * Velinin hesabını ve bütün çocuklarının hesaplarını siler. Önce her çocuğun fotoğrafları silinir; biri bile
 * silinemezse durulur ve hiçbir hesap silinmez. Sonra oturum kapatılır ve ana sayfada sonuç gösterilir.
 */
export async function deleteParentAccount(_previous: DeletionState, formData: FormData): Promise<DeletionState> {
  const user = await requireRole('veli');
  if (!isDeletionConfirmed(formData.get('confirm'))) return { confirmError: errors.confirm };

  try {
    const supabase = await createSupabaseServerClient();
    const { data: children, error: listError } = await supabase
      .from('students')
      .select('profile_id')
      .eq('parent_id', user.id);
    if (listError || !children) return { formError: errors.unavailable };
    for (const child of children) {
      if (!(await deleteStudentPhotos(supabase, String(child.profile_id)))) return { formError: errors.photos };
    }

    const { error } = await supabase.rpc('delete_my_parent_account');
    if (error) return databaseError(error.message);

    // Hesap artık yok: çıkışta bir sorun olsa da kullanıcıya "silinemedi" denmez.
    try {
      await supabase.auth.signOut();
      await setRememberChoice(false);
    } catch {
      // Kalan çerez işe yaramaz: profili olmayan oturum hiçbir sayfayı açamaz ve hiçbir satırı göremez.
    }
  } catch {
    return { formError: errors.unavailable };
  }

  redirect('/?hesap=silindi');
}
