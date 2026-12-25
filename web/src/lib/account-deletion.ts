import { upperTr } from '@/lib/turkish';
import { tr } from '@/strings/tr';

/**
 * Silme onayı: kullanıcı "SİL" yazmış mı? Büyük/küçük harf Türkçe kuralla eşitlenir ("sil" ve "Sil" de olur):
 * telefon klavyesi ilk harfi kendisi büyütür, Türkçe olmayan klavyede "İ" yoktur.
 */
export function isDeletionConfirmed(value: FormDataEntryValue | null): boolean {
  return typeof value === 'string' && upperTr(value.normalize('NFC').trim()) === tr.accountDeletion.confirmWord;
}
