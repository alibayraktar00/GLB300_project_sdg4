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
