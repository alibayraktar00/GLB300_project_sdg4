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
// Silme formunun kendi testleri var (features/account-deletion); burada yalnızca hangi hesap için çizildiğine bakılır.
vi.mock('@/features/account-deletion/DeleteAccount', () => ({
  DeleteAccount: ({ child }: { child?: { id: string; nickname: string } }) => (
    <div data-testid="hesap-sil">{child ? `${child.id}:${child.nickname}` : 'veli'}</div>
  ),
}));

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

async function renderPage(params: { silindi?: string } = {}) {
  render(await GuardianHomePage({ searchParams: Promise.resolve(params) }));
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

describe('Veli paneli: hesap silme', () => {
  it('her çocuğun kartında o çocuk için, en altta velinin kendisi için silme bölümü vardır', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getAllByTestId('hesap-sil').map((element) => element.textContent)).toEqual([
      'c1:Elif',
      'c2:Mavi Kuş',
      'veli',
    ]);
    expect(within(cards()[0] as HTMLElement).getByTestId('hesap-sil')).toHaveTextContent('c1:Elif');
  });

  it('çocuk hesabı silinince sonucu gösterir', async () => {
    respond({ data: [], error: null });
    await renderPage({ silindi: '1' });
    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent(tr.accountDeletion.child.success);
  });
});
