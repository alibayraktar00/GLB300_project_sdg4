import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

import TutorQuestionsPage from './page';

const requireRole = vi.fn();
const query = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn() };
const from = vi.fn();
const createSignedUrls = vi.fn();

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));
vi.mock('@/server/supabase', () => ({
  createSupabaseServerClient: async () => ({ from, storage: { from: () => ({ createSignedUrls }) } }),
}));
vi.mock('./actions', () => ({ answerQuestion: vi.fn() }));

const text = tr.tutorQuestions;
const card = tr.questionCard;

function respond(result: { data: unknown; error: unknown }) {
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.limit.mockResolvedValue(result);
  from.mockReturnValue(query);
}

const QUESTIONS = [
  {
    id: 'q2',
    student_id: 'ogr-1',
    photo_path: 'ogr-1/b.jpg',
    note: 'Üslü ifadeler, 3. soru',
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
      { id: 'a1', body: 'Benim cevabım', created_at: '2026-12-09T09:00:00Z', tutor_id: 'gon-1' },
      { id: 'a2', body: 'Başkasının cevabı', created_at: '2026-12-09T09:01:00Z', tutor_id: 'gon-2' },
      { id: 'a3', body: 'Silinmiş gönüllünün cevabı', created_at: '2026-12-09T09:02:00Z', tutor_id: null },
    ],
  },
];

beforeEach(() => {
  requireRole.mockResolvedValue({ id: 'gon-1', role: 'gonullu', status: 'aktif', display_name: 'Mehmet Demir' });
  createSignedUrls.mockResolvedValue({
    data: [{ path: 'ogr-1/b.jpg', signedUrl: 'https://ornek.supabase.co/sign/b?token=1', error: null }],
    error: null,
  });
});

describe('Gönüllünün soruları (/gonullu/sorular)', () => {
  it('yalnızca gönüllü rolüne açıktır; soruları en yenisi önce ister (hangilerinin geleceğine RLS karar verir)', async () => {
    respond({ data: [], error: null });
    render(await TutorQuestionsPage());
    expect(requireRole).toHaveBeenCalledWith('gonullu');
    expect(from).toHaveBeenCalledWith('questions');
    expect(query.order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(query.eq).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(text.title);
    expect(screen.getByRole('heading', { name: text.emptyTitle })).toBeInTheDocument();
  });

  it('her soruyu fotoğrafı, notu ve cevaplarıyla, altında cevap formuyla gösterir', async () => {
    respond({ data: QUESTIONS, error: null });
    render(await TutorQuestionsPage());
    expect(createSignedUrls).toHaveBeenCalledWith(['ogr-1/b.jpg', 'ogr-1/a.jpg'], 120);

    const items = within(within(screen.getByRole('main')).getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    const [waiting, answered] = items as [HTMLElement, HTMLElement];

    expect(waiting).toHaveTextContent(card.status.bekliyor);
    expect(waiting).toHaveTextContent('Üslü ifadeler, 3. soru');
    expect(within(waiting).getByRole('img', { name: card.photoAlt })).toHaveAttribute(
      'src',
      'https://ornek.supabase.co/sign/b?token=1',
    );

    // Cevap formu: hatırlatma alanın açıklamasıdır; soru kimliği gizli alanda.
    const answer = within(waiting).getByLabelText(text.answer);
    expect(answer.tagName).toBe('TEXTAREA');
    expect(answer).toHaveAttribute('name', 'body');
    expect(answer).toHaveAccessibleDescription('Sadece cevabı değil, çözüm adımlarını yaz.');
    expect(waiting.querySelector('input[type="hidden"][name="question_id"]')).toHaveValue('q2');
    expect(within(waiting).getByRole('button', { name: text.submit })).toHaveAttribute('type', 'submit');

    expect(within(answered).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      card.ownAnswer,
      card.otherTutor,
      'Gönüllü (artık aktif değil)',
    ]);
    expect(answered.querySelector('input[name="question_id"]')).toHaveValue('q1');
  });

  it('sorgu başarısızsa hata durumu gösterir', async () => {
    respond({ data: null, error: { message: 'bağlantı yok' } });
    render(await TutorQuestionsPage());
    expect(screen.getByRole('heading', { name: tr.states.errorTitle })).toBeInTheDocument();
  });
});
