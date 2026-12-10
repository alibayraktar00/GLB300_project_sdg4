import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Topic } from '@/server/topics';
import { tr } from '@/strings/tr';

import StudentPlanPage from './page';

const requireRole = vi.fn();
const order = vi.fn();
const from = vi.fn();
const select = vi.fn();

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));
vi.mock('@/server/supabase', () => ({ createSupabaseServerClient: async () => ({ from }) }));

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

function topic(index: number, title: string, eba: Partial<Topic> = {}): Topic {
  return { id: index + 1, title, sort_order: index + 1, eba_url: null, eba_start_title: null, eba_start_url: null, ...eba };
}

function respond(result: { data: unknown; error: unknown }) {
  order.mockResolvedValue(result);
  select.mockReturnValue({ order });
  from.mockReturnValue({ select });
}

async function renderPage() {
  render(await StudentPlanPage());
}

beforeEach(() => {
  requireRole.mockResolvedValue({ id: 'u1', role: 'ogrenci', status: 'aktif', display_name: 'Mavi Kuş' });
});

describe('Öğrenci planı (/ogrenci/plan)', () => {
  it('yalnızca öğrenci rolüne açıktır ve üniteleri sort_order sırasıyla ister', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(requireRole).toHaveBeenCalledWith('ogrenci');
    expect(from).toHaveBeenCalledWith('topics');
    expect(order).toHaveBeenCalledWith('sort_order', { ascending: true });
    expect(select).toHaveBeenCalledWith('id, title, sort_order, eba_url, eba_start_title, eba_start_url');
  });

  it('başlık, açıklama ve 12 üniteyi numaralı liste olarak gösterir', async () => {
    respond({ data: UNITS.map((title, index) => topic(index, title)), error: null });
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('8. Sınıf Matematik Üniteleri');
    expect(screen.getByText('Telafi planın bu ünitelerden oluşacak.')).toBeInTheDocument();
    const list = within(screen.getByRole('main')).getByRole('list');
    expect(list.tagName).toBe('OL');
    // Her maddenin ilk satırı ünite adıdır (altında EBA bağlantıları olabilir).
    expect(within(list).getAllByRole('listitem').map((item) => item.firstElementChild?.textContent)).toEqual(UNITS);
  });

  it('her ünitenin altında EBA bağlantıları yeni sekmede, yönlendiren bilgisi olmadan açılır', async () => {
    respond({
      data: [
        topic(0, 'Veri Analizi', {
          eba_url: 'https://eba.gov.tr/misafir/ders-detay/2-matematik?kazanimlar=89106%2C89142',
          eba_start_title: 'Bilginin Gücü',
          eba_start_url: 'https://eba.gov.tr/icerik/de2d8563?type=VIDEO',
        }),
      ],
      error: null,
    });
    await renderPage();
    const item = within(screen.getByRole('main')).getByRole('listitem');
    const links = within(item).getAllByRole('link');
    expect(links).toHaveLength(2);

    const [unit, start] = links as [HTMLElement, HTMLElement];
    expect(unit).toHaveTextContent("EBA'da üniteyi aç");
    expect(unit).toHaveAttribute('href', 'https://eba.gov.tr/misafir/ders-detay/2-matematik?kazanimlar=89106%2C89142');
    expect(start).toHaveTextContent('Buradan başla: Bilginin Gücü');
    expect(start).toHaveAttribute('href', 'https://eba.gov.tr/icerik/de2d8563?type=VIDEO');
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      // Görünür ad bağlantı adının başında; ekran okuyucu üniteyi ve yeni sekmeyi de duyar.
      expect(link).toHaveAccessibleName(expect.stringContaining('(Veri Analizi, yeni sekmede açılır)'));
    }
    expect(unit).toHaveAccessibleName(expect.stringMatching(/^EBA'da üniteyi aç/));
  });

  it('"Buradan başla" yoksa yalnızca ünite bağlantısı; EBA adresi yoksa hiç bağlantı gösterilmez', async () => {
    respond({
      data: [
        topic(0, 'Üçgenler', { eba_url: 'https://eba.gov.tr/misafir/ucgenler' }),
        topic(1, 'Geometrik Cisimler'),
      ],
      error: null,
    });
    await renderPage();
    const items = within(screen.getByRole('main')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    const [withUnit, withNothing] = items as [HTMLElement, HTMLElement];
    expect(within(withUnit).getAllByRole('link')).toHaveLength(1);
    expect(within(withUnit).getByRole('link')).toHaveTextContent("EBA'da üniteyi aç");
    expect(within(withUnit).queryByText(/Buradan başla/)).toBeNull();
    expect(within(withNothing).queryByRole('link')).toBeNull();
  });

  it('menüde Plan bağlantısı seçili görünür', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(tr.nav.plan);
  });

  it('liste boşsa sakin bir boş durum gösterir', async () => {
    respond({ data: [], error: null });
    await renderPage();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(tr.studentPlan.emptyTitle);
    expect(screen.getByText(tr.studentPlan.emptyMessage)).toBeInTheDocument();
    expect(document.querySelector('ol')).toBeNull();
  });

  it('sorgu başarısızsa hata durumu gösterir', async () => {
    respond({ data: null, error: { message: 'bağlantı yok' } });
    await renderPage();
    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent(tr.states.errorTitle);
  });
});
