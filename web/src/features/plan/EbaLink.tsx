import { ButtonLink } from '@/components/Button';
import { tr } from '@/strings/tr';

/** Dış bağlantı (EBA): yeni sekmede açılır; ekran okuyucu ünite adını ve yeni sekmeyi de duyar. */
export function EbaLink({ href, unit, children }: { href: string; unit: string; children: string }) {
  return (
    <ButtonLink href={href} external target="_blank" variant="text" icon="open_in_new">
      {children}
      <span className="sr-only">{` ${tr.studentPlan.linkContext(unit)}`}</span>
    </ButtonLink>
  );
}
