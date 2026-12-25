import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { Banner } from '@/components/Banner';
import { Card, CardContent } from '@/components/Card';
import { SectionHeader } from '@/components/SectionHeader';
import { StateView } from '@/components/StateViews';
import { SessionList } from '@/features/sessions/SessionList';
import { type Session, splitSessions } from '@/lib/session';
import { requireRole } from '@/server/session';
import { listSessions, listStudentNames } from '@/server/sessions';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

import styles from '../panel/page.module.css';

export const metadata: Metadata = { title: tr.nav.lessons };

type Upcoming = { sessions: Session[]; names: Map<string, string> };

/**
 * Çocukların henüz bitmemiş dersleri ve rumuzları (RLS: veli yalnızca kendi çocuklarının derslerini ve profilini
 * okur). Sorgu başarısızsa null.
 */
async function loadUpcoming(now: Date): Promise<Upcoming | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const sessions = await listSessions(supabase, { notEndedAt: now });
    if (!sessions) return null;
    const upcoming = splitSessions(sessions, now).upcoming.filter((session) => session.status === 'planlandi');
    const names = await listStudentNames(supabase, upcoming.map((session) => session.student_id));
    return { sessions: upcoming, names };
  } catch {
    return null;
  }
}

/**
 * Velinin Dersler sayfası: çocuklarının yaklaşan dersleri ve bağlantıları ("Derse katıl" yeni sekmede açılır);
 * ders yoksa boş durum. Altta velilerin sorduğu iki sorunun cevabı (görüntülü dersler nasıl yapılır, veli derse
 * nasıl katılır) gösterilir.
 */
export default async function GuardianLessonsPage() {
  await requireRole('veli');
  const upcoming = await loadUpcoming(new Date());
  const text = tr.guardianLessons;
  // Rumuz her zaman yazılır: birden çok çocukta hangi dersin kimin olduğu belli olsun.
  const studentName = (id: string) => upcoming?.names.get(id);

  return (
    <AppShell appRole="veli" currentPath="/veli/dersler">
      <div className={styles.page}>
        <SectionHeader level={1} title={tr.nav.lessons} />
        {upcoming === null ? (
          <Banner tone="error">{text.loadError}</Banner>
        ) : upcoming.sessions.length === 0 ? (
          <StateView icon="play_arrow" title={text.emptyTitle} message={text.emptyBody} />
        ) : (
          <section className={styles.section} aria-labelledby="yaklasan-dersler">
            <SectionHeader id="yaklasan-dersler" title={text.upcomingTitle} />
            <SessionList sessions={upcoming.sessions} studentName={studentName} />
          </section>
        )}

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
