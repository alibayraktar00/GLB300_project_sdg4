import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { COOKIE_NOTICE_STORAGE_KEY } from '@/lib/appearance';
import { REMEMBER_COOKIE_NAME } from '@/lib/session-cookies';
import { tr } from '@/strings/tr';

import CookiesPage from './cerezler/page';
import PrivacyPage from './gizlilik/page';
import TermsPage from './kosullar/page';

const contact = vi.hoisted(() => ({ CONTACT_EMAIL: '[EKİP E-POSTASI]' }));
vi.mock('@/lib/contact', () => contact);

afterEach(() => {
  contact.CONTACT_EMAIL = '[EKİP E-POSTASI]';
});

const main = () => screen.getByRole('main');

describe.each([
  { name: '/gizlilik', Page: PrivacyPage, text: tr.legalPages.privacy, others: ['/cerezler', '/kosullar'] },
  { name: '/cerezler', Page: CookiesPage, text: tr.legalPages.cookies, others: ['/gizlilik', '/kosullar'] },
  { name: '/kosullar', Page: TermsPage, text: tr.legalPages.terms, others: ['/gizlilik', '/cerezler'] },
])('$name', ({ Page, text, others }) => {
  it('başlıkları, öğrenci projesi ve hukuki inceleme uyarısını ve diğer sayfalara bağlantıları gösterir', () => {
    render(<Page />);
    expect(screen.getByRole('heading', { level: 1, name: text.title })).toBeInTheDocument();
    expect(within(main()).getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      ...text.sections.map((section) => section.title),
      tr.legalPages.contactTitle,
    ]);
    expect(main()).toHaveTextContent('Bu bir öğrenci projesidir.');
    expect(main()).toHaveTextContent('hukuki incelemeden geçmedi');
    const links = within(main()).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([...others, '/']);
  });

  it('iletişim adresi doldurulana kadar düz yazı, doldurulunca e-posta bağlantısıdır', () => {
    const { unmount } = render(<Page />);
    expect(main()).toHaveTextContent('[EKİP E-POSTASI]');
    unmount();

    contact.CONTACT_EMAIL = 'ekip@ornek.test';
    render(<Page />);
    expect(screen.getByRole('link', { name: 'ekip@ornek.test' })).toHaveAttribute('href', 'mailto:ekip@ornek.test');
  });
});

describe('/kosullar', () => {
  it('deneme sürümünü, okul ve doktor uyarısını, hesap ve iletişim bilgisi kurallarını yazar', () => {
    render(<TermsPage />);
    for (const rule of [
      'deneme sürümündedir',
      'okulun, öğretmenin ya da resmî eğitimin yerine geçmez',
      'sağlık tavsiyesi vermez',
      'Çocuğun hesabını yalnızca velisi ya da vasisi açar',
      'telefon numarası, adres, e-posta adresi ya da sosyal medya hesabı paylaşma',
    ]) {
      expect(main()).toHaveTextContent(rule);
    }
  });
});

describe('metinler koddaki adlarla aynı', () => {
  it('çerez sayfası kodun yazdığı çerez ve cihaz belleği adlarını listeler', () => {
    render(<CookiesPage />);
    for (const name of [REMEMBER_COOKIE_NAME, COOKIE_NOTICE_STORAGE_KEY, 'auth-token', 'code-verifier']) {
      expect(main()).toHaveTextContent(name);
    }
  });

  it('gizlilik sayfası veri bölgesini ve silme düğmelerini doğru adlarıyla yazar', () => {
    render(<PrivacyPage />);
    for (const name of [
      'eu-central-1',
      'Vercel',
      tr.accountDeletion.child.title,
      tr.accountDeletion.parent.title,
      tr.accountDeletion.confirmWord,
      tr.dailyGoal.question,
    ]) {
      expect(main()).toHaveTextContent(name);
    }
  });
});
