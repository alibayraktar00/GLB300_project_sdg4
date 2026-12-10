import type { Metadata } from 'next';

import { ButtonLink } from '@/components/Button';
import { RoleHome } from '@/components/RoleHome';
import { tr } from '@/strings/tr';

export const metadata: Metadata = { title: tr.nav.volunteerHome };

export default function VolunteerHomePage() {
  // Sorular sayfası gezinmede ayrı bir hedef değil (docs/plan.md G4/G5: panodan açılır).
  return (
    <RoleHome appRole="gonullu">
      <ButtonLink href="/gonullu/sorular" icon="chevron_right">
        {tr.tutorQuestions.homeLink}
      </ButtonLink>
    </RoleHome>
  );
}
