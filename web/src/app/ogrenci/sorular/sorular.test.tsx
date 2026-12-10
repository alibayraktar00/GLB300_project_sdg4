import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

import StudentQuestionsPage from './page';

const requireRole = vi.fn();
const query = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn() };
const from = vi.fn();
const createSignedUrls = vi.fn();
const storageFrom = vi.fn(() => ({ createSignedUrls }));

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));
vi.mock('@/server/supabase', () => ({
  createSupabaseServerClient: async () => ({ from, storage: { from: storageFrom } }),
}));
vi.mock('./actions', () => ({ sendQuestion: vi.fn() }));

const text = tr.studentQuestions;
const card = tr.questionCard;

function respond(result: { data: unknown; error: unknown }) {
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.limit.mockResolvedValue(result);
  from.mockReturnValue(query);
}

async function renderPage() {
  render(await StudentQuestionsPage());
}

const WAITING = {
  id: 'q2',
  student_id: 'ogr-1',
  photo_path: 'ogr-1/b.jpg',
  note: 'Üslü ifadeler, 3. soru',
  status: 'bekliyor',
  created_at: '2026-12-10T11:05:00Z',
  answers: [],
};
const ANSWERED = {
  id: 'q1',
  student_id: 'ogr-1',
  photo_path: 'ogr-1/a.png',
  note: null,
  status: 'cevaplandi',
  created_at: '2026-12-09T08:00:00Z',
  answers: [
    { id: 'a1', body: 'Önce tabanları eşitleyelim.', created_at: '2026-12-09T09:00:00Z', tutor_id: 'gon-1' },
    { id: 'a2', body: 'Sonra üsleri topla.', created_at: '2026-12-09T09:10:00Z', tutor_id: null },
  ],
};

beforeEach(() => {
  requireRole.mockResolvedValue({ id: 'ogr-1', role: 'ogrenci', status: 'aktif', display_name: 'Mavi Kuş' });
  createSignedUrls.mockResolvedValue({
    data: [
      { path: 'ogr-1/b.jpg', signedUrl: 'https://ornek.supabase.co/storage/v1/object/sign/b?token=1', error: null },
      { path: 'ogr-1/a.png', signedUrl: null, error: 'Object not found' },
    ],
    error: null,
  });
});

describe('Öğrencinin soruları (/ogrenci/sorular)', () => {
  it('yalnızca öğrenci rolüne açıktır ve yalnızca kendi sorularını en yenisi önce ister', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(requireRole).toHaveBeenCalledWith('ogrenci');
    expect(from).toHaveBeenCalledWith('questions');
    expect(query.select).toHaveBeenCalledWith('id, student_id, photo_path, note, status, created_at, answers (id, body, created_at, tutor_id)');
    expect(query.eq).toHaveBeenCalledWith('student_id', 'ogr-1');
    expect(query.order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(createSignedUrls).not.toHaveBeenCalled();
  });

  it('başlık, gizlilik uyarısı ve fotoğraf + not alanlı form gösterir', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(text.title);
    expect(screen.getByText('Fotoğrafta yüzün, adın veya okul bilgin görünmesin.')).toBeInTheDocument();

    const photo = screen.getByLabelText(text.photo);
    expect(photo).toHaveAttribute('type', 'file');
    expect(photo).toHaveAttribute('name', 'photo');
    expect(photo).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
    expect(photo).toBeRequired();
    expect(photo).toHaveAccessibleDescription(text.photoHelp);

    const note = screen.getByLabelText(new RegExp(text.note));
    expect(note.tagName).toBe('TEXTAREA');
    expect(note).toHaveAttribute('maxLength', '500');
    expect(note).not.toBeRequired();
    expect(screen.getByRole('button', { name: text.submit })).toHaveAttribute('type', 'submit');
  });

  it('soru yoksa sakin bir boş durum gösterir', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getByRole('heading', { name: text.emptyTitle })).toBeInTheDocument();
    expect(within(screen.getByRole('main')).queryByRole('list')).toBeNull();
  });

  it('soruları durumu, fotoğrafı, notu ve cevabıyla listeler', async () => {
    respond({ data: [WAITING, ANSWERED], error: null });
    await renderPage();
    expect(storageFrom).toHaveBeenCalledWith('soru-fotograflari');
    expect(createSignedUrls).toHaveBeenCalledWith(['ogr-1/b.jpg', 'ogr-1/a.png'], 120);

    const items = within(within(screen.getByRole('main')).getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    const [waiting, answered] = items as [HTMLElement, HTMLElement];

    expect(waiting).toHaveTextContent(card.status.bekliyor);
    expect(waiting).toHaveTextContent('Üslü ifadeler, 3. soru');
    expect(waiting).toHaveTextContent(/Gönderildi: 10 Ara 2026 14:05/);
    expect(within(waiting).getByRole('img', { name: card.photoAlt })).toHaveAttribute(
      'src',
      'https://ornek.supabase.co/storage/v1/object/sign/b?token=1',
    );
    expect(within(waiting).queryByRole('heading', { name: card.answerTitle })).toBeNull();

    expect(answered).toHaveTextContent(card.status.cevaplandi);
    expect(answered).toHaveTextContent('Önce tabanları eşitleyelim.');
    // Hesabı silinmiş gönüllünün cevabı kalır, yazarı "artık aktif değil" diye gösterilir.
    expect(within(answered).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      card.answerTitle,
      'Gönüllü (artık aktif değil)',
    ]);
    expect(answered).toHaveTextContent('Sonra üsleri topla.');
    // İmzalı adres üretilemezse kırık resim yerine açıklama gösterilir.
    expect(within(answered).queryByRole('img')).toBeNull();
    expect(answered).toHaveTextContent(card.photoMissing);
  });

  it('menüde Sorular bağlantısı seçili görünür', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(tr.nav.questions);
  });

  it('sorgu başarısızsa hata durumu gösterir', async () => {
    respond({ data: null, error: { message: 'bağlantı yok' } });
    await renderPage();
    expect(screen.getByRole('heading', { name: tr.states.errorTitle })).toBeInTheDocument();
  });
});
