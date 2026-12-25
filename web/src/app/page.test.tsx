import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NoticeProvider } from '@/components/Notice';
import { tr } from '@/strings/tr';

import NotFound from './not-found';
import HomePage from './page';

async function renderHome(params: { hesap?: string } = {}) {
  return render(
    <NoticeProvider>
      {await HomePage({ searchParams: Promise.resolve(params) })}
    </NoticeProvider>,
  );
}

afterEach(() => vi.unstubAllEnvs());

describe('Ana sayfa', () => {
  it('tek bir ana başlık gösterir', async () => {
    await renderHome();
    const basliklar = screen.getAllByRole('heading', { level: 1 });
    expect(basliklar).toHaveLength(1);
    expect(basliklar[0]).toHaveTextContent(tr.home.title);
  });

  it('kısa açıklama metnini gösterir', async () => {
    await renderHome();
    expect(screen.getByText(tr.home.description)).toBeInTheDocument();
  });

  it('ana alan (main) tek ve "içeriğe geç" hedefidir; altbilgi bağlantıları vardır', async () => {
    await renderHome();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toHaveAttribute('id', 'icerik');
    expect(screen.getByRole('link', { name: 'Gizlilik' })).toHaveAttribute('href', '/gizlilik');
    expect(screen.getByRole('link', { name: 'Çerezler' })).toHaveAttribute('href', '/cerezler');
  });

  it('Veliyim / Gönüllüyüm / Öğrenciyim seçenekleri ve öğrenci notu görünür', async () => {
    await renderHome();
    expect(screen.getByRole('link', { name: /Veliyim/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Gönüllüyüm/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Öğrenciyim/ })).toBeInTheDocument();
    expect(screen.getByText(tr.home.studentNote)).toBeInTheDocument();
  });

  it('başlık sırası atlanmaz: h1 sonra h2', async () => {
    await renderHome();
    expect(screen.getByRole('heading', { level: 2, name: tr.home.chooseTitle })).toBeInTheDocument();
  });

  it('"Nasıl çalışır" bölümünde görüntülü derslerin nasıl yapıldığı anlatılır', async () => {
    await renderHome();
    const section = screen.getByRole('region', { name: tr.home.howTitle });
    expect(within(section).getByText(tr.lessonInfo.videoTitle)).toBeInTheDocument();
    expect(within(section).getByText(tr.lessonInfo.videoText)).toBeInTheDocument();
  });

  it('"Güvenli ve ücretsiz" bölümünde gönüllülerin nasıl seçildiği tek bir kartta anlatılır', async () => {
    await renderHome();
    const section = screen.getByRole('region', { name: tr.home.safetyTitle });
    expect(within(section).getAllByText(tr.lessonInfo.volunteerTitle)).toHaveLength(1);
    expect(within(section).getByText(tr.lessonInfo.volunteerText)).toBeInTheDocument();
    expect(within(section).queryByText('Onaylı gönüllüler')).toBeNull();
    expect(within(section).queryByText(/Başvurular yönetici tarafından incelenir/)).toBeNull();
  });

  it('gönüllü seçimi metni veli açıklama metnindeki (c) bölümüyle aynıdır', () => {
    expect(tr.lessonInfo.volunteerTitle).toBe('Gönüllüler nasıl seçilir?');
    expect(tr.lessonInfo.volunteerText).toBe(
      'Gönüllüler üniversite öğrencilerinden oluşur ve başvuru sırasında üniversite e-posta adreslerini kullanırlar. Başvurular, öğrenci belgeleri proje ekibi tarafından kontrol edilene kadar beklemede kalır. Onay almayan gönüllüler hiçbir öğrenciyle eşleştirilmez. Ayrıca gönüllülerin, çocuklarla iletişim kurallarını anlatan kısa bir rehberi okuması gerekir.',
    );
    expect(tr.home.safety.map((item) => item.title)).not.toContain('Onaylı gönüllüler');
  });

  it('üretimde galeri bağlantısı görünmez; geliştirmede görünür', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { unmount } = await renderHome();
    expect(screen.queryByRole('link', { name: tr.home.galleryLink })).toBeNull();
    unmount();

    vi.stubEnv('NODE_ENV', 'development');
    await renderHome();
    expect(screen.getByRole('link', { name: tr.home.galleryLink })).toHaveAttribute('href', '/galeri');
  });

  it('veli hesabı silinince sonucu gösterir; diğer zamanlarda göstermez', async () => {
    const { unmount } = await renderHome({ hesap: 'silindi' });
    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent('Hesabınız ve çocuklarınızın verileri silindi.');
    unmount();
    await renderHome();
    expect(screen.queryByText(tr.accountDeletion.parent.success)).toBeNull();
  });
});

describe('404 sayfası', () => {
  it('sakin dil: tek h1 ve ana sayfaya dönüş bağlantısı', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { level: 1, name: tr.notFound.title })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: tr.notFound.home })).toHaveAttribute('href', '/');
  });
});
