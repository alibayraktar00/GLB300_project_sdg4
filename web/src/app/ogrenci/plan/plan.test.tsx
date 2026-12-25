import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { TopicProgress } from '@/lib/catch-up-plan';
import type { Topic } from '@/server/topics';
import { tr } from '@/strings/tr';

import StudentPlanPage from './page';

const requireRole = vi.fn();
const topicsQuery = { select: vi.fn(), order: vi.fn() };
const progressQuery = { select: vi.fn(), eq: vi.fn() };
const from = vi.fn((table: string) => (table === 'topics' ? topicsQuery : progressQuery));

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));
vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: async () => ({ from }) }));
vi.mock('./actions', () => ({ saveMissedTopics: vi.fn(), setTopicDone: vi.fn() }));

const UNITS = [
  'Çarpanlar ve Katlar',
  'Üslü İfadeler',
  'Kareköklü İfadeler',
  'Veri Analizi',
  'Basit Olayların Olma Olasılığı',
  'Cebirsel İfadeler ve Özdeşlikler',
  'Doğrusal Denklemler',
  'Eşitsizlikler',
  'Üçgenler',
  'Eşlik ve Benzerlik',
  'Dönüşüm Geometrisi',
  'Geometrik Cisimler',
];

const text = tr.studentPlan;

function topic(index: number, title: string, eba: Partial<Topic> = {}): Topic {
  return { id: index + 1, title, sort_order: index + 1, eba_url: null, eba_start_title: null, eba_start_url: null, ...eba };
}

const ALL_TOPICS = UNITS.map((title, index) => topic(index, title));

function respond(
  topics: { data: unknown; error: unknown },
  progress: { data: unknown; error: unknown } = { data: [], error: null },
) {
  topicsQuery.select.mockReturnValue(topicsQuery);
  topicsQuery.order.mockResolvedValue(topics);
  progressQuery.select.mockReturnValue(progressQuery);
  progressQuery.eq.mockResolvedValue(progress);
}

const missed = (topic_id: number, completed_at: string | null = null): TopicProgress => ({
  topic_id,
  missed: true,
  completed_at,
});

async function renderPage(params: { adim?: string; hata?: string } = {}) {
  render(await StudentPlanPage({ searchParams: Promise.resolve(params) }));
}

const main = () => within(screen.getByRole('main'));

beforeEach(() => {
  vi.clearAllMocks();
  requireRole.mockResolvedValue({ id: 'u1', role: 'ogrenci', status: 'aktif', display_name: 'Mavi Kuş' });
});

describe('Öğrenci planı (/ogrenci/plan)', () => {
  it('yalnızca öğrenci rolüne açıktır; üniteleri sırasıyla ve yalnızca kendi plan satırlarını ister', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(requireRole).toHaveBeenCalledWith('ogrenci');
    expect(from).toHaveBeenCalledWith('topics');
    expect(topicsQuery.order).toHaveBeenCalledWith('sort_order', { ascending: true });
    expect(from).toHaveBeenCalledWith('topic_progress');
    expect(progressQuery.select).toHaveBeenCalledWith('topic_id, missed, completed_at');
    expect(progressQuery.eq).toHaveBeenCalledWith('student_id', 'u1');
  });

  it('menüde Plan bağlantısı seçili görünür', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(tr.nav.plan);
  });

  it('ünite listesi boşsa sakin bir boş durum gösterir', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(text.emptyTitle);
    expect(document.querySelector('form')).toBeNull();
  });

  it('ünite ya da plan sorgusu başarısızsa hata durumu gösterir', async () => {
    respond({ data: null, error: { message: 'bağlantı yok' } });
    await renderPage();
    expect(main().getByRole('status')).toHaveTextContent(tr.states.errorTitle);

    document.body.innerHTML = '';
    respond({ data: ALL_TOPICS, error: null }, { data: null, error: { message: 'bağlantı yok' } });
    await renderPage();
    expect(main().getByRole('status')).toHaveTextContent(tr.states.errorTitle);
  });

  describe('1. adım: Hangi konuları kaçırdın?', () => {
    it('plan yoksa 12 üniteyi sırasıyla, işaretsiz onay kutusu olarak gösterir', async () => {
      respond({ data: ALL_TOPICS, error: null });
      await renderPage();
      const group = main().getByRole('group', { name: text.chooseTitle });
      expect(group).toHaveAccessibleDescription(text.chooseHelp);
      const boxes = within(group).getAllByRole('checkbox');
      expect(boxes.map((box) => box.closest('label')?.textContent)).toEqual(UNITS);
      for (const box of boxes) {
        expect(box).not.toBeChecked();
        expect(box).toHaveAttribute('name', 'topic');
      }
      expect(within(group).getByRole('checkbox', { name: 'Üslü İfadeler' })).toHaveAttribute('value', '2');
      expect(main().getByRole('button', { name: text.save })).toHaveAttribute('type', 'submit');
      // Henüz plan yok: "Plana dön" bağlantısı ve ilerleme gösterilmez.
      expect(main().queryByRole('link', { name: text.backToPlan })).toBeNull();
      expect(screen.queryByRole('progressbar')).toBeNull();
    });

    it('"Konuları değiştir" ile gelindiğinde plandaki üniteler işaretli gelir ve plana dönülebilir', async () => {
      respond(
        { data: ALL_TOPICS, error: null },
        { data: [missed(2), missed(5, '2026-12-20T10:00:00Z'), { topic_id: 7, missed: false, completed_at: null }], error: null },
      );
      await renderPage({ adim: 'konular' });
      const checked = main()
        .getAllByRole('checkbox')
        .filter((box) => (box as HTMLInputElement).checked)
        .map((box) => box.getAttribute('value'));
      expect(checked).toEqual(['2', '5']);
      expect(main().getByRole('link', { name: text.backToPlan })).toHaveAttribute('href', '/ogrenci/plan');
    });

    it('hiç ünite seçilmeden kaydedilirse ne yapılacağını söyler', async () => {
      respond({ data: ALL_TOPICS, error: null });
      await renderPage({ adim: 'konular', hata: 'secim' });
      expect(main().getByRole('alert')).toHaveTextContent(text.errors.noneSelected);
    });

    it('kayıt başarısızsa nötr bir hata gösterir', async () => {
      respond({ data: ALL_TOPICS, error: null });
      await renderPage({ adim: 'konular', hata: 'kayit' });
      expect(main().getByRole('alert')).toHaveTextContent(text.errors.unavailable);
    });
  });

  describe('2. adım: plan', () => {
    const progress = [missed(9), missed(2, '2026-12-20T10:00:00Z'), missed(4), { topic_id: 6, missed: false, completed_at: '2026-12-19T10:00:00Z' }];

    it('yalnızca kaçırılan üniteleri müfredat sırasıyla gösterir', async () => {
      respond({ data: ALL_TOPICS, error: null }, { data: progress, error: null });
      await renderPage();
      expect(main().queryByRole('checkbox')).toBeNull();
      const list = main().getByRole('list');
      expect(list.tagName).toBe('OL');
      expect(within(list).getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
        'Üslü İfadeler',
        'Veri Analizi',
        'Üçgenler',
      ]);
    });

    it('üstte "İlerleme: X / Y konu (%Z)" ve ilerleme çubuğu; plandan çıkarılan ünite sayılmaz', async () => {
      respond({ data: ALL_TOPICS, error: null }, { data: progress, error: null });
      await renderPage();
      expect(main().getByText('İlerleme: 1 / 3 konu (%33)')).toBeInTheDocument();
      const bar = screen.getByRole('progressbar', { name: text.progressLabel });
      expect(bar).toHaveAttribute('value', '33');
      expect(bar).toHaveAttribute('aria-valuetext', '%33 tamamlandı');
    });

    it('"Konuları değiştir" 1. adıma götürür', async () => {
      respond({ data: ALL_TOPICS, error: null }, { data: progress, error: null });
      await renderPage();
      expect(main().getByRole('link', { name: text.changeTopics })).toHaveAttribute('href', '/ogrenci/plan?adim=konular');
    });

    it('her ünitede "Bitirdim" aç/kapa düğmesi (aria-pressed) ve 5 dakikalık tekrar notu vardır', async () => {
      respond({ data: ALL_TOPICS, error: null }, { data: progress, error: null });
      await renderPage();
      const items = within(main().getByRole('list')).getAllByRole('listitem');
      expect(items).toHaveLength(3);
      for (const item of items) {
        expect(within(item).getByText(text.tiredNote)).toBeInTheDocument();
      }

      const [ussu, veri] = items as [HTMLElement, HTMLElement];
      const doneButton = within(ussu).getByRole('button', { name: /^Bitirdim/ });
      expect(doneButton).toHaveAttribute('aria-pressed', 'true');
      expect(doneButton).toHaveAccessibleName(/^Bitirdim ?\(Üslü İfadeler\)$/);
      expect(doneButton).toHaveAttribute('type', 'submit');
      // Basılıysa form bitmedi (0), değilse bitti (1) gönderir.
      const ussuForm = doneButton.closest('form') as HTMLFormElement;
      expect(new FormData(ussuForm).get('topic')).toBe('2');
      expect(new FormData(ussuForm).get('done')).toBe('0');

      const notDone = within(veri).getByRole('button', { name: /^Bitirdim/ });
      expect(notDone).toHaveAttribute('aria-pressed', 'false');
      expect(new FormData(notDone.closest('form') as HTMLFormElement).get('done')).toBe('1');
    });

    it('ünitelerin EBA bağlantıları yeni sekmede, yönlendiren bilgisi olmadan açılır', async () => {
      respond(
        {
          data: [
            topic(3, 'Veri Analizi', {
              eba_url: 'https://eba.gov.tr/misafir/ders-detay/2-matematik?kazanimlar=89106%2C89142',
              eba_start_title: 'Bilginin Gücü',
              eba_start_url: 'https://eba.gov.tr/icerik/de2d8563?type=VIDEO',
            }),
            topic(8, 'Üçgenler'),
          ],
          error: null,
        },
        { data: [missed(4), missed(9)], error: null },
      );
      await renderPage();
      const [withLinks, withNothing] = within(main().getByRole('list')).getAllByRole('listitem') as [
        HTMLElement,
        HTMLElement,
      ];
      const links = within(withLinks).getAllByRole('link');
      expect(links).toHaveLength(2);
      const [unit, start] = links as [HTMLElement, HTMLElement];
      expect(unit).toHaveTextContent("EBA'da üniteyi aç");
      expect(unit).toHaveAttribute('href', 'https://eba.gov.tr/misafir/ders-detay/2-matematik?kazanimlar=89106%2C89142');
      expect(start).toHaveTextContent('Buradan başla: Bilginin Gücü');
      expect(start).toHaveAttribute('href', 'https://eba.gov.tr/icerik/de2d8563?type=VIDEO');
      for (const link of links) {
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(link).toHaveAccessibleName(expect.stringContaining('(Veri Analizi, yeni sekmede açılır)'));
      }
      expect(within(withNothing).queryByRole('link')).toBeNull();
    });

    it('"Bitirdim" kaydedilemezse nötr bir hata gösterir', async () => {
      respond({ data: ALL_TOPICS, error: null }, { data: progress, error: null });
      await renderPage({ hata: 'kayit' });
      expect(main().getByRole('alert')).toHaveTextContent(text.errors.unavailable);
    });
  });
});
