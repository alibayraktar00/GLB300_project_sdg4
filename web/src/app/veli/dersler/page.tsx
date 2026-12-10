import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { Card, CardContent } from '@/components/Card';
import { SectionHeader } from '@/components/SectionHeader';
import { StateView } from '@/components/StateViews';
import { requireRole } from '@/server/session';
import { tr } from '@/strings/tr';

import styles from '../panel/page.module.css';

export const metadata: Metadata = { title: tr.nav.lessons };

/**
 * Velinin Dersler sayfası. Ders planlama henüz yok: ders bağlantıları burada görünecek. Şimdilik boş durum ve
 * velilerin sorduğu iki sorunun cevabı (görüntülü dersler nasıl yapılır, veli derse nasıl katılır) gösterilir.
 */
export default async function GuardianLessonsPage() {
  await requireRole('veli');
  const text = tr.guardianLessons;

  return (
    <AppShell appRole="veli" currentPath="/veli/dersler">
      <div className={styles.page}>
        <SectionHeader level={1} title={tr.nav.lessons} />
        <StateView icon="play_arrow" title={text.emptyTitle} message={text.emptyBody} />

        <section className={styles.section} aria-labelledby="dersler-hakkinda">
          <SectionHeader id="dersler-hakkinda" title={text.helpTitle} />
          <ul className={styles.list}>
            <li>
              <Card>
                <CardContent icon="play_arrow" title={tr.lessonInfo.videoTitle} description={tr.lessonInfo.videoText} />
              </Card>
            </li>
            <li>
              <Card>
                <CardContent
                  icon="family_restroom"
                  title={tr.lessonInfo.guardianJoinTitle}
                  description={tr.lessonInfo.guardianJoinText}
                />
              </Card>
            </li>
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
