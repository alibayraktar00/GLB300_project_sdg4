import type { Metadata } from 'next';

import { LegalPage } from '@/components/LegalPage';
import { tr } from '@/strings/tr';

const { privacy, cookies } = tr.legalPages;

export const metadata: Metadata = { title: privacy.title };

export default function PrivacyPage() {
  return <LegalPage {...privacy} related={{ href: '/cerezler', label: cookies.title }} />;
}
