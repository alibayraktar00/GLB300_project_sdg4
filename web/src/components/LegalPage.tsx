import { ButtonLink } from '@/components/Button';
import { PublicPage } from '@/components/PublicPage';
import { SectionHeader } from '@/components/SectionHeader';
import { CONTACT_EMAIL } from '@/lib/contact';
import { tr } from '@/strings/tr';

import styles from './LegalPage.module.css';

/** Bölüm: giriş cümlesi, maddeler (başında kısa bir ad olabilir) ve kapanış cümlesi. */
type LegalSection = {
  title: string;
  intro?: string;
  items?: readonly { term?: string; text: string }[];
  outro?: string;
};

type LegalPageProps = {
  title: string;
  intro: string;
  sections: readonly LegalSection[];
  /** Diğer yasal sayfalara bağlantılar. */
  related: readonly { href: string; label: string }[];
};

/**
 * `/gizlilik`, `/cerezler` ve `/kosullar` sayfaları. Metinler `tr.legalPages` içindedir ve docs/kvkk-veri.md ile kodun yaptığını
 * anlatır; kod değişince ikisi de güncellenmelidir. Metin değişirse `CONSENT_TEXT_VERSION` da değişir (lib/consent.ts).
 */
export function LegalPage({ title, intro, sections, related }: LegalPageProps) {
  const text = tr.legalPages;
  return (
    <PublicPage>
      <div className={styles.page}>
        <SectionHeader level={1} title={title} />
        <p className={styles.notice}>
          <strong>{text.noticeTitle}</strong> {text.notice}
        </p>
        <p className={styles.body}>{intro}</p>

        {sections.map((section) => (
          <section key={section.title} className={styles.section}>
            <SectionHeader title={section.title} />
            {section.intro ? <p className={styles.body}>{section.intro}</p> : null}
            {section.items ? (
              <ul className={styles.list}>
                {section.items.map((item) => (
                  <li key={item.text}>
                    {item.term ? <strong>{`${item.term}: `}</strong> : null}
                    {item.text}
                  </li>
                ))}
              </ul>
            ) : null}
            {section.outro ? <p className={styles.body}>{section.outro}</p> : null}
          </section>
        ))}

        <section className={styles.section}>
          <SectionHeader title={text.contactTitle} />
          <p className={styles.body}>
            {text.contact}{' '}
            {CONTACT_EMAIL.includes('@') ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : CONTACT_EMAIL}
          </p>
        </section>

        <div className={styles.links}>
          {related.map((page) => (
            <ButtonLink key={page.href} href={page.href} variant="text">
              {page.label}
            </ButtonLink>
          ))}
          <ButtonLink href="/" variant="secondary" icon="arrow_back">
            {tr.common.homeLink}
          </ButtonLink>
        </div>
      </div>
    </PublicPage>
  );
}
