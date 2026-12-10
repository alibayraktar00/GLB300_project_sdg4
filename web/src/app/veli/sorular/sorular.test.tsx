import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

import GuardianQuestionsPage from './page';

const requireRole = vi.fn();
const query = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn() };
const children = { select: vi.fn() };
const from = vi.fn();
const createSignedUrls = vi.fn();

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));
vi.mock('@/server/supabase', () => ({
  createSupabaseServerClient: async () => ({ from, storage: { from: () => ({ createSignedUrls }) } }),
}));

const text = tr.guardianQuestions;
const card = tr.questionCard;

function respond(questions: { data: unknown; error: unknown }, kids: { data: unknown; error: unknown }) {
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.limit.mockResolvedValue(questions);
  children.select.mockResolvedValue(kids);
  from.mockImplementation((table: string) => (table === 'questions' ? query : children));
}

const KIDS = {
  data: [
    { profile_id: 'ogr-1', profile: { display_name: 'Mavi Kuş' } },
    { profile_id: 'ogr-2', profile: [{ display_name: 'Sarı Ayı' }] },
  ],
  error: null,
};

beforeEach(() => {
  requireRole.mockResolvedValue({ id: 'veli-1', role: 'veli', status: 'aktif', display_name: 'Ayşe Yılmaz' });
  createSignedUrls.mockResolvedValue({ data: [], error: null });
});

describe('Velinin soru sayfası (/veli/sorular)', () => {
  it('yalnızca veli rolüne açıktır; soru yoksa boş durum gösterir', async () => {
    respond({ data: [], error: null }, KIDS);
    render(await GuardianQuestionsPage());
    expect(requireRole).toHaveBeenCalledWith('veli');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(text.title);
    expect(screen.getByRole('heading', { name: text.emptyTitle })).toBeInTheDocument();
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(tr.nav.questions);
  });

  it('soruları çocuğun rumuzu, durumu ve cevaplarıyla gösterir; form ya da düğme yoktur', async () => {
    respond(
      {
        data: [
          {
            id: 'q2',
            student_id: 'ogr-2',
            photo_path: 'ogr-2/b.jpg',
            note: 'Eşitsizlik',
            status: 'bekliyor',
            created_at: '2026-12-10T11:05:00Z',
            answers: [],
          },
          {
            id: 'q1',
            student_id: 'ogr-1',
            photo_path: 'ogr-1/a.jpg',
            note: null,
            status: 'cevaplandi',
            created_at: '2026-12-09T08:00:00Z',
            answers: [
              { id: 'a1', body: 'Adım adım çözüm', created_at: '2026-12-09T09:00:00Z', tutor_id: 'gon-1' },
              { id: 'a2', body: 'Eski cevap', created_at: '2026-12-09T09:01:00Z', tutor_id: null },
            ],
          },
        ],
        error: null,
      },
      KIDS,
    );
    render(await GuardianQuestionsPage());
    const main = screen.getByRole('main');
    const [second, first] = within(within(main).getByRole('list')).getAllByRole('listitem') as [HTMLElement, HTMLElement];

    expect(second).toHaveTextContent('Öğrenci: Sarı Ayı');
    expect(second).toHaveTextContent(card.status.bekliyor);
    expect(first).toHaveTextContent('Öğrenci: Mavi Kuş');
    expect(first).toHaveTextContent('Adım adım çözüm');
    expect(within(first).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      card.answerTitle,
      'Gönüllü (artık aktif değil)',
    ]);

    expect(within(main).queryByRole('textbox')).toBeNull();
    expect(main.querySelector('form')).toBeNull();
  });

  it('sorgulardan biri başarısızsa hata durumu gösterir', async () => {
    respond({ data: [], error: null }, { data: null, error: { message: 'yok' } });
    render(await GuardianQuestionsPage());
    expect(screen.getByRole('heading', { name: tr.states.errorTitle })).toBeInTheDocument();
  });
});
