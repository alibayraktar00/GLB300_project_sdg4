import type { Metadata } from 'next';

import { LegalPage } from '@/components/LegalPage';
import { tr } from '@/strings/tr';

const { privacy, cookies, terms } = tr.legalPages;

export const metadata: Metadata = { title: cookies.title };

export default function CookiesPage() {
  return (
    <LegalPage
      {...cookies}
      related={[
        { href: '/gizlilik', label: privacy.title },
        { href: '/kosullar', label: terms.title },
      ]}
    />
  );
}
