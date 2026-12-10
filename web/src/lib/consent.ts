/**
 * Onay metinlerinin sürümü. Veli kaydında (aydınlatma metni, kullanım koşulları) ve çocuk hesabı açılırken
 * (açık rıza) `public.consents` tablosuna bu değer yazılır; böylece velinin hangi metni onayladığı bilinir.
 *
 * Aydınlatma metni, kullanım koşulları ya da açık rıza metni değiştiğinde bu değeri de değiştirin
 * (ör. '2027-01'). Biçim veritabanındaki kuralla aynı olmalı: küçük harf, rakam, nokta, tire, alt çizgi;
 * en çok 40 karakter (supabase/migrations/20261212000000_consents.sql).
 *
 * 'taslak': metinler henüz yazılmadı (/gizlilik ve /cerezler yer tutucu). Yayından önce gerçek sürümle değişmeli.
 */
export const CONSENT_TEXT_VERSION = '2026-12-taslak';

/** Veritabanındaki `consents.text_version` kuralı. */
export const CONSENT_VERSION_PATTERN = /^[a-z0-9][a-z0-9._-]{0,39}$/;
