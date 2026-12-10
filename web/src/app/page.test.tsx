import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NoticeProvider } from '@/components/Notice';
import { tr } from '@/strings/tr';

import NotFound from './not-found';
import HomePage from './page';

function renderHome() {
  return render(
    <NoticeProvider>
      <HomePage />
    </NoticeProvider>,
  );
}

afterEach(() => vi.unstubAllEnvs());

describe('Ana sayfa', () => {
  it('tek bir ana başlık gösterir', () => {
    renderHome();
    const basliklar = screen.getAllByRole('heading', { level: 1 });
    expect(basliklar).toHaveLength(1);
    expect(basliklar[0]).toHaveTextContent(tr.home.title);
  });

  it('kısa açıklama metnini gösterir', () => {
    renderHome();
    expect(screen.getByText(tr.home.description)).toBeInTheDocument();
  });

  it('ana alan (main) tek ve "içeriğe geç" hedefidir; altbilgi bağlantıları vardır', () => {
    renderHome();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toHaveAttribute('id', 'icerik');
    expect(screen.getByRole('link', { name: 'Gizlilik' })).toHaveAttribute('href', '/gizlilik');
    expect(screen.getByRole('link', { name: 'Çerezler' })).toHaveAttribute('href', '/cerezler');
  });

  it('Veliyim / Gönüllüyüm / Öğrenciyim seçenekleri ve öğrenci notu görünür', () => {
    renderHome();
    expect(screen.getByRole('link', { name: /Veliyim/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Gönüllüyüm/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Öğrenciyim/ })).toBeInTheDocument();
    expect(screen.getByText(tr.home.studentNote)).toBeInTheDocument();
  });

  it('başlık sırası atlanmaz: h1 sonra h2', () => {
    renderHome();
    expect(screen.getByRole('heading', { level: 2, name: tr.home.chooseTitle })).toBeInTheDocument();
  });

  it('"Nasıl çalışır" bölümünde görüntülü derslerin nasıl yapıldığı anlatılır', () => {
    renderHome();
    const section = screen.getByRole('region', { name: tr.home.howTitle });
    expect(within(section).getByText(tr.lessonInfo.videoTitle)).toBeInTheDocument();
    expect(within(section).getByText(tr.lessonInfo.videoText)).toBeInTheDocument();
  });

  it('"Güvenli ve ücretsiz" bölümünde gönüllülerin nasıl seçildiği anlatılır', () => {
    renderHome();
    const section = screen.getByRole('region', { name: tr.home.safetyTitle });
    expect(within(section).getByText(tr.lessonInfo.volunteerTitle)).toBeInTheDocument();
    expect(within(section).getByText(tr.lessonInfo.volunteerText)).toBeInTheDocument();
  });

  it('üretimde galeri bağlantısı görünmez; geliştirmede görünür', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { unmount } = renderHome();
    expect(screen.queryByRole('link', { name: tr.home.galleryLink })).toBeNull();
    unmount();

    vi.stubEnv('NODE_ENV', 'development');
    renderHome();
    expect(screen.getByRole('link', { name: tr.home.galleryLink })).toHaveAttribute('href', '/galeri');
  });
});

describe('404 sayfası', () => {
  it('sakin dil: tek h1 ve ana sayfaya dönüş bağlantısı', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { level: 1, name: tr.notFound.title })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: tr.notFound.home })).toHaveAttribute('href', '/');
  });
});
