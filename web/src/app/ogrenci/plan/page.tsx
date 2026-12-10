import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { ButtonLink } from '@/components/Button';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { listTopics, type Topic } from '@/server/topics';
import { tr } from '@/strings/tr';

import styles from './page.module.css';

export const metadata: Metadata = { title: tr.nav.plan };

/** Ünite listesini okur; Supabase ayarlı değilse ya da sorgu başarısızsa null. */
async function loadTopics(): Promise<Topic[] | null> {
  try {
    return await listTopics(await createSupabaseServerClient());
  } catch {
    return null;
  }
}

/** Dış bağlantı (EBA): yeni sekmede açılır; ekran okuyucu ünite adını ve yeni sekmeyi de duyar. */
function EbaLink({ href, unit, children }: { href: string; unit: string; children: string }) {
  return (
    <ButtonLink href={href} external target="_blank" variant="text" icon="open_in_new">
      {children}
      <span className="sr-only">{` ${tr.studentPlan.linkContext(unit)}`}</span>
    </ButtonLink>
  );
}

/**
 * Öğrencinin planı (şimdilik): 8. sınıf matematik ünitelerinin sıralı listesi. Her ünitenin altında, varsa EBA
 * sayfası ve "Buradan başla" içeriği bağlantı olarak gösterilir.
 */
export default async function StudentPlanPage() {
  await requireRole('ogrenci');
  const topics = await loadTopics();
  const text = tr.studentPlan;

  return (
    <AppShell appRole="ogrenci" currentPath="/ogrenci/plan">
      <div className={styles.page}>
        <SectionHeader level={1} title={text.title} subtitle={text.intro} />
        {topics === null ? (
          <ErrorState />
        ) : topics.length === 0 ? (
          <EmptyState title={text.emptyTitle} message={text.emptyMessage} />
        ) : (
          <ol className={styles.list}>
            {topics.map((topic) => (
              <li key={topic.id} className={styles.item}>
                <span className={styles.unit}>{topic.title}</span>
                {topic.eba_url || topic.eba_start_url ? (
                  <span className={styles.links}>
                    {topic.eba_url ? (
                      <EbaLink href={topic.eba_url} unit={topic.title}>
                        {text.ebaUnit}
                      </EbaLink>
                    ) : null}
                    {topic.eba_start_title && topic.eba_start_url ? (
                      <EbaLink href={topic.eba_start_url} unit={topic.title}>
                        {text.ebaStart(topic.eba_start_title)}
                      </EbaLink>
                    ) : null}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </AppShell>
  );
}
