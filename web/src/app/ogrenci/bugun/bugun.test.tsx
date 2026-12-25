import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Session } from '@/lib/session';
import { tr } from '@/strings/tr';

import StudentTodayPage from './page';

const sessionsQuery = { select: vi.fn(), gt: vi.fn(), order: vi.fn(), limit: vi.fn() };
const topicsQuery = { select: vi.fn(), order: vi.fn() };
const progressQuery = { select: vi.fn(), eq: vi.fn() };
const from = vi.fn((table: string) =>
  table === 'topics' ? topicsQuery : table === 'topic_progress' ? progressQuery : sessionsQuery,
);
const requireRole = vi.fn();

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));
vi.mock('@/components/SignOutButton', () => ({ SignOutButton: () => null }));

vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: async () => ({ from }) }));

const text = tr.studentToday;

function session(id: string, startsAt: string, status: Session['status'] = 'planlandi'): Session {
  return {
    id,
    student_id: '22222222-2222-2222-2222-222222222222',
    starts_at: startsAt,
    duration_minutes: 40,
    meeting_url: `https://meet.google.com/${id}`,
    status,
  };
}

function respond(result: { data: unknown; error: unknown }) {
  sessionsQuery.select.mockReturnValue(sessionsQuery);
  sessionsQuery.gt.mockReturnValue(sessionsQuery);
  sessionsQuery.order.mockReturnValue(sessionsQuery);
  sessionsQuery.limit.mockResolvedValue(result);
}

function respondPlan(progress: { data: unknown; error: unknown }) {
  topicsQuery.select.mockReturnValue(topicsQuery);
  topicsQuery.order.mockResolvedValue({
    data: [
      { id: 1, title: 'Çarpanlar ve Katlar', eba_url: 'https://eba.gov.tr/1', eba_start_title: null, eba_start_url: null },
      { id: 2, title: 'Üslü İfadeler', eba_url: 'https://eba.gov.tr/2', eba_start_title: null, eba_start_url: null },
    ],
    error: null,
  });
  progressQuery.select.mockReturnValue(progressQuery);
  progressQuery.eq.mockResolvedValue(progress);
}

async function renderPage() {
  render(await StudentTodayPage());
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-25T09:00:00Z'));
  requireRole.mockResolvedValue({ id: 'o1', role: 'ogrenci', status: 'aktif', display_name: 'Elif' });
  respondPlan({ data: [], error: null });
});

afterEach(() => vi.useRealTimers());

describe('Öğrencinin Bugün sayfası (/ogrenci/bugun): yaklaşan dersler', () => {
  it('öğrenci rol sayfasıdır ve yalnızca henüz bitmemiş olabilecek dersleri ister', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(requireRole).toHaveBeenCalledWith('ogrenci');
    expect(from).toHaveBeenCalledWith('sessions');
    // En uzun ders 90 dakika: 07:30'dan önce başlayan ders bitmiştir.
    expect(sessionsQuery.gt).toHaveBeenCalledWith('starts_at', '2026-12-25T07:30:00.000Z');
  });

  it('yaklaşan dersleri yakın olan önce, "Derse katıl" bağlantısıyla gösterir; bitmiş dersler görünmez', async () => {
    respond({
      data: [
        session('sonra', '2026-12-28T12:30:00Z'),
        session('suruyor', '2026-12-25T08:40:00Z'),
        session('bitti', '2026-12-25T07:45:00Z'),
        session('isaretli', '2026-12-29T12:30:00Z', 'yapilmadi'),
      ],
      error: null,
    });
    await renderPage();
    const section = screen.getByRole('region', { name: text.sessionsTitle });
    const items = within(section).getAllByRole('listitem');
    expect(items.map((item) => within(item).getByRole('heading').textContent)).toEqual([
      '25 Aralık Cuma 11:40',
      '28 Aralık Pazartesi 15:30',
    ]);
    const join = within(items[1] as HTMLElement).getByRole('link');
    expect(join).toHaveTextContent(tr.sessionCard.join);
    expect(join).toHaveAccessibleName(expect.stringContaining('(28 Aralık Pazartesi 15:30, yeni sekmede açılır)'));
    expect(join).toHaveAttribute('href', 'https://meet.google.com/sonra');
    expect(join).toHaveAttribute('target', '_blank');
    expect(join).toHaveAttribute('rel', 'noopener noreferrer');
    expect(within(items[1] as HTMLElement).getByText('40 dakika')).toBeInTheDocument();
  });

  it('ders yoksa sakin bir metin, sorgu başarısızsa hata bandı gösterir', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getByText(text.sessionsEmpty)).toBeInTheDocument();

    document.body.innerHTML = '';
    respond({ data: null, error: { message: 'bağlantı yok' } });
    await renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent(text.loadError);
  });
});

describe('Öğrencinin Bugün sayfası: günlük hedef', () => {
  it('öğrencinin kendi planındaki ilk bitmemiş üniteyi derslerin üstünde gösterir', async () => {
    respond({ data: [], error: null });
    respondPlan({
      data: [
        { topic_id: 2, missed: true, completed_at: null },
        { topic_id: 1, missed: true, completed_at: '2026-12-20T10:00:00Z' },
      ],
      error: null,
    });
    await renderPage();
    expect(progressQuery.eq).toHaveBeenCalledWith('student_id', 'o1');
    expect(screen.getByText(tr.dailyGoal.unit('Üslü İfadeler'))).toBeInTheDocument();
    expect(
      within(screen.getByRole('main')).getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([tr.dailyGoal.title, text.sessionsTitle]);
  });

  it('plan okunamazsa yalnızca hedef bölümü hata gösterir, dersler görünür', async () => {
    respond({ data: [], error: null });
    respondPlan({ data: null, error: { message: 'bağlantı yok' } });
    await renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent(tr.dailyGoal.loadError);
    expect(screen.getByText(text.sessionsEmpty)).toBeInTheDocument();
  });
});
