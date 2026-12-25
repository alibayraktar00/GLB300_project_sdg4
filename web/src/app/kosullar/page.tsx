import type { Metadata } from 'next';

import { LegalPage } from '@/components/LegalPage';
import { tr } from '@/strings/tr';

const { privacy, cookies, terms } = tr.legalPages;

export const metadata: Metadata = { title: terms.title };

export default function TermsPage() {
  return (
    <LegalPage
      {...terms}
      related={[
        { href: '/gizlilik', label: privacy.title },
        { href: '/cerezler', label: cookies.title },
      ]}
    />
  );
}
