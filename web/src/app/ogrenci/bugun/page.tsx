import type { Metadata } from 'next';

import { Banner } from '@/components/Banner';
import { RoleHome } from '@/components/RoleHome';
import { SectionHeader } from '@/components/SectionHeader';
import { SessionList } from '@/features/sessions/SessionList';
import styles from '@/features/sessions/sessions.module.css';
import { type Session, splitSessions } from '@/lib/session';
import { listSessions } from '@/server/sessions';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

export const metadata: Metadata = { title: tr.nav.today };

/** Öğrencinin henüz bitmemiş dersleri (RLS: yalnızca kendi dersleri). Sorgu başarısızsa null. */
async function loadUpcoming(now: Date): Promise<Session[] | null> {
  try {
    const sessions = await listSessions(await createSupabaseServerClient(), { notEndedAt: now });
    return sessions ? splitSessions(sessions, now).upcoming.filter((session) => session.status === 'planlandi') : null;
  } catch {
    return null;
  }
}

/** Öğrencinin Bugün sayfası: karşılama ve yaklaşan dersler ("Derse katıl" yeni sekmede açılır). */
export default async function StudentTodayPage() {
  const upcoming = await loadUpcoming(new Date());
  const text = tr.studentToday;

  return (
    <RoleHome appRole="ogrenci">
      <section className={styles.section} aria-labelledby="yaklasan-derslerin">
        <SectionHeader id="yaklasan-derslerin" title={text.sessionsTitle} />
        {upcoming === null ? (
          <Banner tone="error">{text.loadError}</Banner>
        ) : upcoming.length === 0 ? (
          <p className={styles.empty}>{text.sessionsEmpty}</p>
        ) : (
          <SessionList sessions={upcoming} />
        )}
      </section>
    </RoleHome>
  );
}
