import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

import GuardianHomePage from './page';

const requireRole = vi.fn();
const studentsQuery = { select: vi.fn(), order: vi.fn() };
const progressQuery = { select: vi.fn(), in: vi.fn() };
const from = vi.fn((table: string) => (table === 'students' ? studentsQuery : progressQuery));

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));
vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: async () => ({ from }) }));
vi.mock('@/components/SignOutButton', () => ({ SignOutButton: () => null }));

const CHILDREN = [
  { profile_id: 'c1', username: 'elif8', grade: 8, profile: { display_name: 'Elif' } },
  { profile_id: 'c2', username: 'mavikus', grade: 8, profile: { display_name: 'Mavi Kuş' } },
];

function respond(progress: { data: unknown; error: unknown }) {
  studentsQuery.select.mockReturnValue(studentsQuery);
  studentsQuery.order.mockResolvedValue({ data: CHILDREN, error: null });
  progressQuery.select.mockReturnValue(progressQuery);
  progressQuery.in.mockResolvedValue(progress);
}

async function renderPage() {
  render(await GuardianHomePage({ searchParams: Promise.resolve({}) }));
}

const cards = () => within(screen.getByRole('main')).getAllByRole('listitem');

beforeEach(() => {
  vi.clearAllMocks();
  requireRole.mockResolvedValue({ id: 'v1', role: 'veli', status: 'aktif', display_name: 'Ayşe' });
});

describe('Veli paneli: plan ilerlemesi', () => {
  it('her çocuğun yanında yalnızca "Plan ilerlemesi: %Z" gösterir', async () => {
    respond({
      data: [
        { student_id: 'c1', missed: true, completed_at: '2026-12-20T10:00:00Z' },
        { student_id: 'c1', missed: true, completed_at: null },
        { student_id: 'c1', missed: true, completed_at: null },
        { student_id: 'c1', missed: true, completed_at: null },
        { student_id: 'c1', missed: false, completed_at: '2026-12-19T10:00:00Z' },
      ],
      error: null,
    });
    await renderPage();
    expect(progressQuery.in).toHaveBeenCalledWith('student_id', ['c1', 'c2']);

    const [elif, mavi] = cards() as [HTMLElement, HTMLElement];
    expect(within(elif).getByText('Plan ilerlemesi: %25')).toBeInTheDocument();
    // Ünite adı, sayı ya da tarih gösterilmez.
    expect(elif).not.toHaveTextContent(/konu|ünite|\/|2026/i);
    expect(within(mavi).getByText(tr.guardianPanel.planNotStarted)).toBeInTheDocument();
  });

  it('ilerleme okunamazsa çocuk listesi yine görünür, ilerleme satırı gösterilmez', async () => {
    respond({ data: null, error: { message: 'bağlantı yok' } });
    await renderPage();
    expect(cards()).toHaveLength(2);
    expect(screen.queryByText(/Plan ilerlemesi/)).toBeNull();
  });
});
