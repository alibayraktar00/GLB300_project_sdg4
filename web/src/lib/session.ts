import { tr } from '@/strings/tr';

/**
 * Ders takvimi (`public.sessions`) için saf yardımcılar: form doğrulaması, Türkiye saatinin çevrilmesi, yaklaşan /
 * geçmiş ayrımı ve katılım oranı. Kurallar veritabanındakiyle aynıdır
 * (supabase/migrations/20261225100000_sessions.sql); birini değiştirirken ötekini de değiştirin.
 */

export type SessionStatus = 'planlandi' | 'yapildi' | 'yapilmadi';

export type Session = {
  id: string;
  student_id: string;
  starts_at: string;
  duration_minutes: number;
  meeting_url: string;
  status: SessionStatus;
};

export const SESSION_COLUMNS = 'id, student_id, starts_at, duration_minutes, meeting_url, status';

export const MIN_DURATION = 15;
export const MAX_DURATION = 90;
export const DEFAULT_DURATION = 40;
export const MAX_MEETING_URL_LENGTH = 500;

/** Yalnızca Google Meet ve Zoom (alt alan adları dahil). Bağlantı href olarak basılır. */
const MEETING_URL = /^https:\/\/(meet\.google\.com\/|zoom\.us\/|[a-z0-9-]+\.zoom\.us\/)\S*$/;

export function isMeetingUrl(value: string): boolean {
  return value.length <= MAX_MEETING_URL_LENGTH && MEETING_URL.test(value);
}

/**
 * Türkiye 2016'dan beri yaz saati uygulamaz; saat her zaman UTC+3'tür. Gönüllünün yazdığı tarih ve saat bu
 * dilimde kabul edilir.
 */
const ISTANBUL_OFFSET = '+03:00';
const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000;

/** "2026-12-30" + "14:05" (Türkiye saati) -> ISO zaman; tarih ya da saat geçersizse null. */
export function istanbulDateTime(date: string, time: string): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!d || !t) return null;
  const [year, month, day, hour, minute] = [d[1], d[2], d[3], t[1], t[2]].map(Number) as [number, number, number, number, number];
  if (hour > 23 || minute > 59) return null;
  // 30 Şubat gibi tarihler Date'te taşar; bileşenler geri okununca aynı değilse tarih geçersizdir.
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return new Date(`${date}T${time}:00${ISTANBUL_OFFSET}`);
}

/** Türkiye saatiyle bugünün tarihi ("2026-12-25"): tarih alanının `min` değeri. */
export function istanbulToday(now: Date): string {
  return new Date(now.getTime() + ISTANBUL_OFFSET_MS).toISOString().slice(0, 10);
}

export type SessionField = 'student' | 'date' | 'time' | 'duration' | 'link';

export type SessionFormCheck =
  | { ok: true; studentId: string; startsAt: string; duration: number; meetingUrl: string }
  | { ok: false; fieldErrors: Partial<Record<SessionField, string>> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const str = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '');

/** Yeni ders formunu doğrular. Ders zamanı `now`dan sonra olmalı. Atama denetimi veritabanındadır (RLS). */
export function checkSessionForm(formData: FormData, now: Date): SessionFormCheck {
  const errors = tr.tutorSessions.errors;
  const fieldErrors: Partial<Record<SessionField, string>> = {};

  const studentId = str(formData.get('student'));
  if (!UUID.test(studentId)) fieldErrors.student = errors.studentRequired;

  const date = str(formData.get('date'));
  const time = str(formData.get('time'));
  const dateOk = istanbulDateTime(date, '00:00') !== null;
  const timeOk = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  if (!dateOk) fieldErrors.date = errors.dateInvalid;
  if (!timeOk) fieldErrors.time = errors.timeInvalid;
  const startsAt = dateOk && timeOk ? istanbulDateTime(date, time) : null;
  if (startsAt && startsAt.getTime() <= now.getTime()) fieldErrors.date = errors.inPast;

  const durationText = str(formData.get('duration'));
  const duration = /^\d{1,3}$/.test(durationText) ? Number(durationText) : NaN;
  if (!(duration >= MIN_DURATION && duration <= MAX_DURATION)) fieldErrors.duration = errors.durationInvalid;

  const meetingUrl = str(formData.get('link'));
  if (!isMeetingUrl(meetingUrl)) fieldErrors.link = errors.linkInvalid;

  if (Object.keys(fieldErrors).length > 0 || !startsAt) return { ok: false, fieldErrors };
  return { ok: true, studentId, startsAt: startsAt.toISOString(), duration, meetingUrl };
}

/** Dersin bitiş zamanı (ms). */
export function sessionEnd(session: Pick<Session, 'starts_at' | 'duration_minutes'>): number {
  return Date.parse(session.starts_at) + session.duration_minutes * 60 * 1000;
}

/**
 * Yaklaşan: henüz bitmemiş (süren ders de katılınabilsin diye yaklaşanlardadır), yakın olan önce.
 * Geçmiş: bitmiş, en yenisi önce.
 */
export function splitSessions<T extends Pick<Session, 'starts_at' | 'duration_minutes'>>(
  sessions: readonly T[],
  now: Date,
): { upcoming: T[]; past: T[] } {
  const byStart = [...sessions].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  return {
    upcoming: byStart.filter((session) => sessionEnd(session) > now.getTime()),
    past: byStart.filter((session) => sessionEnd(session) <= now.getTime()).reverse(),
  };
}

/** Katılım: yapildi / (yapildi + yapilmadi). Henüz işaretlenmemiş (planlandi) dersler sayılmaz. */
export function attendance(sessions: readonly Pick<Session, 'status'>[]): { done: number; total: number; fraction: number } {
  const done = sessions.filter((session) => session.status === 'yapildi').length;
  const total = done + sessions.filter((session) => session.status === 'yapilmadi').length;
  return { done, total, fraction: total === 0 ? 0 : done / total };
}
