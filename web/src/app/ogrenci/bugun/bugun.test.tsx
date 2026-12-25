import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Session } from '@/lib/session';
import { tr } from '@/strings/tr';

import StudentTodayPage from './page';

const sessionsQuery = { select: vi.fn(), gt: vi.fn(), order: vi.fn(), limit: vi.fn() };
const from = vi.fn(() => sessionsQuery);

vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: async () => ({ from }) }));
// RoleHome rolü denetler ve AppShell çizer (kendi testleri var); burada yalnızca içeriği sarar.
vi.mock('@/components/RoleHome', () => ({
  RoleHome: ({ appRole, children }: { appRole: string; children: ReactNode }) => (
    <main data-role={appRole}>{children}</main>
  ),
}));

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

async function renderPage() {
  render(await StudentTodayPage());
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-25T09:00:00Z'));
});

afterEach(() => vi.useRealTimers());

describe('Öğrencinin Bugün sayfası (/ogrenci/bugun): yaklaşan dersler', () => {
  it('öğrenci rol sayfasıdır ve yalnızca henüz bitmemiş olabilecek dersleri ister', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getByRole('main')).toHaveAttribute('data-role', 'ogrenci');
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
