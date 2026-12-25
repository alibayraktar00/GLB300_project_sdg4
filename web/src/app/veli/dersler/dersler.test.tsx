import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Session } from '@/lib/session';
import { tr } from '@/strings/tr';

import GuardianLessonsPage from './page';

const requireRole = vi.fn();

const sessionsQuery = { select: vi.fn(), gt: vi.fn(), order: vi.fn(), limit: vi.fn() };
const profilesQuery = { select: vi.fn(), in: vi.fn() };
const from = vi.fn((table: string) => (table === 'sessions' ? sessionsQuery : profilesQuery));

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));
vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: async () => ({ from }) }));

const ELIF = '22222222-2222-2222-2222-222222222222';
const ALI = '55555555-5555-5555-5555-555555555555';

function session(id: string, studentId: string, startsAt: string): Session {
  return { id, student_id: studentId, starts_at: startsAt, duration_minutes: 30, meeting_url: `https://zoom.us/j/${id}`, status: 'planlandi' };
}

function respond(sessions: { data: unknown; error: unknown } = { data: [], error: null }) {
  sessionsQuery.select.mockReturnValue(sessionsQuery);
  sessionsQuery.gt.mockReturnValue(sessionsQuery);
  sessionsQuery.order.mockReturnValue(sessionsQuery);
  sessionsQuery.limit.mockResolvedValue(sessions);
  profilesQuery.select.mockReturnValue(profilesQuery);
  profilesQuery.in.mockResolvedValue({
    data: [
      { id: ELIF, display_name: 'Elif' },
      { id: ALI, display_name: 'Ali' },
    ],
    error: null,
  });
}

async function renderPage() {
  render(await GuardianLessonsPage());
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-25T09:00:00Z'));
  respond();
  requireRole.mockResolvedValue({ id: 'v1', role: 'veli', status: 'aktif', display_name: 'Ayşe Yılmaz' });
});

afterEach(() => vi.useRealTimers());

describe('Velinin Dersler sayfası (/veli/dersler)', () => {
  it('yalnızca veli rolüne açıktır; tek h1 ve menüde Dersler seçili', async () => {
    await renderPage();
    expect(requireRole).toHaveBeenCalledWith('veli');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(tr.nav.lessons);
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(tr.nav.lessons);
  });

  it('henüz ders yokken bağlantının burada görüneceğini söyler', async () => {
    await renderPage();
    const main = screen.getByRole('main');
    expect(within(main).getByText(tr.guardianLessons.emptyTitle)).toBeInTheDocument();
    expect(within(main).getByText(tr.guardianLessons.emptyBody)).toBeInTheDocument();
  });

  it('çocukların yaklaşan derslerini rumuz ve "Derse katıl" bağlantısıyla gösterir; boş durum gösterilmez', async () => {
    respond({
      data: [session('b', ALI, '2026-12-27T12:30:00Z'), session('a', ELIF, '2026-12-26T07:00:00Z')],
      error: null,
    });
    await renderPage();
    const main = screen.getByRole('main');
    expect(within(main).queryByText(tr.guardianLessons.emptyTitle)).toBeNull();
    const section = screen.getByRole('region', { name: tr.guardianLessons.upcomingTitle });
    const items = within(section).getAllByRole('listitem');
    expect(items.map((item) => within(item).getByRole('heading').textContent)).toEqual([
      '26 Aralık Cumartesi 10:00',
      '27 Aralık Pazar 15:30',
    ]);
    expect(within(items[0] as HTMLElement).getByText('Öğrenci: Elif')).toBeInTheDocument();
    expect(within(items[1] as HTMLElement).getByText('Öğrenci: Ali')).toBeInTheDocument();
    const join = within(items[0] as HTMLElement).getByRole('link');
    expect(join).toHaveTextContent(tr.sessionCard.join);
    expect(join).toHaveAttribute('href', 'https://zoom.us/j/a');
    expect(join).toHaveAttribute('target', '_blank');
    // Yardım metinleri derslerin altında kalır.
    expect(screen.getByRole('region', { name: tr.guardianLessons.helpTitle })).toBeInTheDocument();
  });

  it('dersler okunamazsa hata bandı gösterir', async () => {
    respond({ data: null, error: { message: 'bağlantı yok' } });
    await renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent(tr.guardianLessons.loadError);
  });

  it('görüntülü derslerin nasıl yapıldığını ve velinin derse nasıl katıldığını anlatır', async () => {
    await renderPage();
    const section = screen.getByRole('region', { name: tr.guardianLessons.helpTitle });
    for (const text of [
      tr.lessonInfo.videoTitle,
      tr.lessonInfo.videoText,
      tr.lessonInfo.guardianJoinTitle,
      tr.lessonInfo.guardianJoinText,
    ]) {
      expect(within(section).getByText(text)).toBeInTheDocument();
    }
  });
});
