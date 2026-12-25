/** Yüzdeyi Türkçe yazımla verir: 0.3 -> "%30" (yüzde işareti önde). */
export function formatPercent(fraction: number): string {
  return new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 0 }).format(fraction);
}

/** Tarih ve saati Türkiye saatiyle kısa yazar: "10 Ara 2026 14:05". */
export function formatDateTime(value: string | Date): string {
  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  }).format(new Date(value));
}

/** Ders zamanı, Türkiye saatiyle ve gün adıyla: "28 Aralık Pazartesi 15:30". */
export function formatSessionTime(value: string | Date): string {
  return new Intl.DateTimeFormat('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  }).format(new Date(value));
}
