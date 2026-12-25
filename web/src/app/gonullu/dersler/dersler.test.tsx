import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Session } from '@/lib/session';
import { tr } from '@/strings/tr';

import TutorSessionsPage from './page';

const requireRole = vi.fn();
const assignmentsQuery = { select: vi.fn(), eq: vi.fn() };
const profilesQuery = { select: vi.fn(), in: vi.fn() };
const sessionsQuery = { select: vi.fn(), order: vi.fn(), limit: vi.fn() };
const from = vi.fn((table: string) =>
  table === 'tutor_assignments' ? assignmentsQuery : table === 'profiles' ? profilesQuery : sessionsQuery,
);

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));
vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: async () => ({ from }) }));
vi.mock('./actions', () => ({ addSession: vi.fn(), setSessionStatus: vi.fn() }));

const text = tr.tutorSessions;
const ELIF = '22222222-2222-2222-2222-222222222222';
const ALI = '55555555-5555-5555-5555-555555555555';

function session(id: string, startsAt: string, status: Session['status'] = 'planlandi', studentId = ELIF): Session {
  return { id, student_id: studentId, starts_at: startsAt, duration_minutes: 40, meeting_url: `https://zoom.us/j/${id}`, status };
}

function respond({
  students = [ELIF, ALI],
  sessions = [] as Session[],
  sessionsError = null as unknown,
} = {}) {
  assignmentsQuery.select.mockReturnValue(assignmentsQuery);
  assignmentsQuery.eq.mockResolvedValue({ data: students.map((student_id) => ({ student_id })), error: null });
  profilesQuery.select.mockReturnValue(profilesQuery);
  profilesQuery.in.mockResolvedValue({
    data: [
      { id: ELIF, display_name: 'Elif' },
      { id: ALI, display_name: 'Ali' },
    ].filter((row) => students.includes(row.id)),
    error: null,
  });
  sessionsQuery.select.mockReturnValue(sessionsQuery);
  sessionsQuery.order.mockReturnValue(sessionsQuery);
  sessionsQuery.limit.mockResolvedValue({ data: sessionsError ? null : sessions, error: sessionsError });
}

async function renderPage(params: { hata?: string } = {}) {
  render(await TutorSessionsPage({ searchParams: Promise.resolve(params) }));
}

const main = () => within(screen.getByRole('main'));

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-25T09:00:00Z')); // Türkiye saatiyle 12:00
  requireRole.mockResolvedValue({ id: 'gon-1', role: 'gonullu', status: 'aktif', display_name: 'Mehmet Demir' });
});

afterEach(() => vi.useRealTimers());

describe('Gönüllünün Dersler sayfası (/gonullu/dersler)', () => {
  it('yalnızca gönüllü rolüne açıktır; menüde Dersler seçili ve atanmış öğrenciler istenir', async () => {
    respond();
    await renderPage();
    expect(requireRole).toHaveBeenCalledWith('gonullu');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(text.title);
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(tr.nav.lessons);
    expect(assignmentsQuery.eq).toHaveBeenCalledWith('tutor_id', 'gon-1');
  });

  it('yeni ders formu: atanmış öğrenciler (rumuza göre), tarih, saat, süre ve bağlantı', async () => {
    respond();
    await renderPage();
    const section = screen.getByRole('region', { name: text.formTitle });
    const student = within(section).getByRole('combobox', { name: text.student });
    expect(within(student).getAllByRole('option').map((option) => option.textContent)).toEqual([
      text.studentPlaceholder,
      'Ali',
      'Elif',
    ]);
    expect(within(section).getByLabelText(text.date)).toHaveAttribute('type', 'date');
    expect(within(section).getByLabelText(text.date)).toHaveAttribute('min', '2026-12-25');
    expect(within(section).getByLabelText(text.time)).toHaveAccessibleDescription(text.timeHelp);
    const duration = within(section).getByRole('spinbutton', { name: text.duration });
    expect(duration).toHaveValue(40);
    expect(duration).toHaveAttribute('min', '15');
    expect(duration).toHaveAttribute('max', '90');
    expect(within(section).getByRole('textbox', { name: text.link })).toHaveAccessibleDescription(text.linkHelp);
    expect(within(section).getByRole('button', { name: text.submit })).toHaveAttribute('type', 'submit');
  });

  it('yaklaşan ve geçmiş dersleri ayırır; geçmiş derslerde "Yapıldı / Yapılmadı" vardır', async () => {
    respond({
      sessions: [
        session('a1', '2026-12-27T12:30:00Z'),
        session('a2', '2026-12-25T08:40:00Z'), // sürüyor: yaklaşanlarda
        session('p1', '2026-12-20T12:30:00Z', 'yapildi', ALI),
        session('p2', '2026-12-22T12:30:00Z'),
      ],
    });
    await renderPage();

    const upcoming = screen.getByRole('region', { name: text.upcomingTitle });
    const upcomingItems = within(upcoming).getAllByRole('listitem');
    expect(upcomingItems.map((item) => within(item).getByRole('heading').textContent)).toEqual([
      '25 Aralık Cuma 11:40',
      '27 Aralık Pazar 15:30',
    ]);
    expect(within(upcomingItems[0] as HTMLElement).getByText('Öğrenci: Elif')).toBeInTheDocument();
    const link = within(upcomingItems[1] as HTMLElement).getByRole('link');
    expect(link).toHaveAttribute('href', 'https://zoom.us/j/a1');
    expect(link).toHaveAttribute('target', '_blank');
    expect(within(upcoming).queryByRole('button', { name: text.markDone })).toBeNull();

    const past = screen.getByRole('region', { name: text.pastTitle });
    const [newest, oldest] = within(past).getAllByRole('listitem') as [HTMLElement, HTMLElement];
    expect(within(newest).getByRole('heading')).toHaveTextContent('22 Aralık Salı 15:30');
    expect(within(newest).getByRole('group', { name: text.statusQuestion })).toBeInTheDocument();
    expect(within(newest).getByRole('button', { name: text.markDone })).toHaveAttribute('aria-pressed', 'false');
    expect(within(newest).getByRole('button', { name: text.markMissed })).toHaveAttribute('aria-pressed', 'false');
    expect(within(newest).getByText(tr.sessionCard.status.planlandi)).toBeInTheDocument();
    expect(within(newest).queryByRole('link')).toBeNull();

    const done = within(oldest).getByRole('button', { name: text.markDone });
    expect(done).toHaveAttribute('aria-pressed', 'true');
    expect(done).toHaveAttribute('name', 'status');
    expect(done).toHaveAttribute('value', 'yapildi');
    expect(within(oldest).getByRole('button', { name: text.markMissed })).toHaveAttribute('value', 'yapilmadi');
    expect(within(oldest).getByText('Öğrenci: Ali')).toBeInTheDocument();
  });

  it('"Katılım: X / Y ders (%Z)" yapıldı / (yapıldı + yapılmadı) sayar', async () => {
    respond({
      sessions: [
        session('p1', '2026-12-10T12:30:00Z', 'yapildi'),
        session('p2', '2026-12-11T12:30:00Z', 'yapildi'),
        session('p3', '2026-12-12T12:30:00Z', 'yapilmadi'),
        session('p4', '2026-12-13T12:30:00Z', 'planlandi'),
        session('a1', '2026-12-30T12:30:00Z', 'planlandi'),
      ],
    });
    await renderPage();
    expect(main().getByText('Katılım: 2 / 3 ders (%67)')).toBeInTheDocument();
  });

  it('henüz işaretlenmiş ders yoksa bunu söyler; liste boşsa sakin metin gösterir', async () => {
    respond();
    await renderPage();
    expect(main().getByText(text.attendanceNone)).toBeInTheDocument();
    expect(main().getByText(text.upcomingEmpty)).toBeInTheDocument();
    expect(main().getByText(text.pastEmpty)).toBeInTheDocument();
  });

  it('atanmış öğrenci ve ders yoksa boş durum gösterir, form gösterilmez', async () => {
    respond({ students: [] });
    await renderPage();
    expect(main().getByRole('heading', { level: 2 })).toHaveTextContent(text.noStudentsTitle);
    expect(main().queryByRole('combobox')).toBeNull();
  });

  it('sorgu başarısızsa hata durumu; durum kaydedilemezse hata bandı gösterir', async () => {
    respond({ sessionsError: { message: 'bağlantı yok' } });
    await renderPage();
    expect(main().getByRole('status')).toHaveTextContent(tr.states.errorTitle);

    document.body.innerHTML = '';
    respond();
    await renderPage({ hata: 'durum' });
    expect(main().getByRole('alert')).toHaveTextContent(text.errors.unavailable);
  });
});
