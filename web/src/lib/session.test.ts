import { describe, expect, it } from 'vitest';

import { tr } from '@/strings/tr';

import { attendance, checkSessionForm, isMeetingUrl, istanbulDateTime, istanbulToday, splitSessions } from './session';

const errors = tr.tutorSessions.errors;
const NOW = new Date('2026-12-25T09:00:00Z'); // Türkiye saatiyle 12:00
const STUDENT = '22222222-2222-2222-2222-222222222222';

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const valid = { student: STUDENT, date: '2026-12-28', time: '15:30', duration: '40', link: 'https://meet.google.com/abc-defg-hij' };

describe('isMeetingUrl', () => {
  it('Google Meet ve Zoom bağlantılarını kabul eder', () => {
    for (const url of ['https://meet.google.com/abc-defg-hij', 'https://zoom.us/j/123?pwd=x', 'https://us02web.zoom.us/j/1']) {
      expect(isMeetingUrl(url), url).toBe(true);
    }
  });

  it('başka adresleri reddeder', () => {
    for (const url of [
      'http://meet.google.com/abc',
      'https://meet.google.com.ornek.com/abc',
      'https://kotuzoom.us/j/1',
      'https://ornek.com/zoom.us/',
      'javascript:alert(1)',
      'https://meet.google.com/abc def',
      'https://zoom.us',
      `https://zoom.us/${'a'.repeat(500)}`,
    ]) {
      expect(isMeetingUrl(url), url).toBe(false);
    }
  });
});

describe('istanbulDateTime / istanbulToday', () => {
  it('Türkiye saatini (UTC+3) çevirir', () => {
    expect(istanbulDateTime('2026-12-28', '15:30')?.toISOString()).toBe('2026-12-28T12:30:00.000Z');
    // Yazın da aynı fark (Türkiye yaz saati uygulamaz).
    expect(istanbulDateTime('2027-07-01', '09:00')?.toISOString()).toBe('2027-07-01T06:00:00.000Z');
  });

  it('geçersiz tarih ve saati reddeder', () => {
    expect(istanbulDateTime('2026-02-30', '10:00')).toBeNull();
    expect(istanbulDateTime('28.12.2026', '10:00')).toBeNull();
    expect(istanbulDateTime('2026-12-28', '24:00')).toBeNull();
    expect(istanbulDateTime('2026-12-28', '9:00')).toBeNull();
  });

  it('bugünü Türkiye saatiyle verir', () => {
    expect(istanbulToday(new Date('2026-12-25T22:30:00Z'))).toBe('2026-12-26');
    expect(istanbulToday(NOW)).toBe('2026-12-25');
  });
});

describe('checkSessionForm', () => {
  it('geçerli formu çevirir', () => {
    expect(checkSessionForm(form({ ...valid, link: '  https://zoom.us/j/1  ' }), NOW)).toEqual({
      ok: true,
      studentId: STUDENT,
      startsAt: '2026-12-28T12:30:00.000Z',
      duration: 40,
      meetingUrl: 'https://zoom.us/j/1',
    });
  });

  it('her alan için ayrı hata verir', () => {
    expect(checkSessionForm(form({ student: '', date: '', time: '', duration: '', link: '' }), NOW)).toEqual({
      ok: false,
      fieldErrors: {
        student: errors.studentRequired,
        date: errors.dateInvalid,
        time: errors.timeInvalid,
        duration: errors.durationInvalid,
        link: errors.linkInvalid,
      },
    });
  });

  it('geçmiş zamanı reddeder', () => {
    const check = checkSessionForm(form({ ...valid, date: '2026-12-25', time: '11:59' }), NOW);
    expect(check).toEqual({ ok: false, fieldErrors: { date: errors.inPast } });
  });

  it('süre 15–90 arasında tam sayı olmalı', () => {
    for (const duration of ['14', '91', '40.5', '-20', 'kırk']) {
      expect(checkSessionForm(form({ ...valid, duration }), NOW), duration).toEqual({
        ok: false,
        fieldErrors: { duration: errors.durationInvalid },
      });
    }
    expect(checkSessionForm(form({ ...valid, duration: '15' }), NOW).ok).toBe(true);
    expect(checkSessionForm(form({ ...valid, duration: '90' }), NOW).ok).toBe(true);
  });
});

describe('splitSessions / attendance', () => {
  const at = (iso: string, duration_minutes = 40) => ({ starts_at: iso, duration_minutes });

  it('süren ders yaklaşanlardadır; yaklaşanlar yakın olan önce, geçmişler en yeni önce', () => {
    const running = at('2026-12-25T08:30:00Z'); // 08:30–09:10 UTC, şu an 09:00
    const ended = at('2026-12-25T08:00:00Z'); // 08:00–08:40
    const older = at('2026-12-20T08:00:00Z');
    const later = at('2026-12-27T08:00:00Z');
    const { upcoming, past } = splitSessions([later, older, running, ended], NOW);
    expect(upcoming).toEqual([running, later]);
    expect(past).toEqual([ended, older]);
  });

  it('katılım yalnızca yapıldı ve yapılmadı işaretlenen dersleri sayar', () => {
    expect(
      attendance([{ status: 'yapildi' }, { status: 'yapildi' }, { status: 'yapilmadi' }, { status: 'planlandi' }]),
    ).toEqual({ done: 2, total: 3, fraction: 2 / 3 });
    expect(attendance([{ status: 'planlandi' }])).toEqual({ done: 0, total: 0, fraction: 0 });
  });
});
