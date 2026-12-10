import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

import GuardianLessonsPage from './page';

const requireRole = vi.fn();

vi.mock('@/server/session', () => ({ requireRole: (...args: unknown[]) => requireRole(...args) }));

async function renderPage() {
  render(await GuardianLessonsPage());
}

beforeEach(() => {
  requireRole.mockResolvedValue({ id: 'v1', role: 'veli', status: 'aktif', display_name: 'Ayşe Yılmaz' });
});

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
