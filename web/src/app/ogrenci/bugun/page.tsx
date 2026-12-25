import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { Banner } from '@/components/Banner';
import { SectionHeader } from '@/components/SectionHeader';
import { SignOutButton } from '@/components/SignOutButton';
import { DailyGoalSection } from '@/features/daily-goal/DailyGoalSection';
import { SessionList } from '@/features/sessions/SessionList';
import styles from '@/features/sessions/sessions.module.css';
import { type DailyGoal, pickDailyGoal } from '@/lib/daily-goal';
import { type Session, splitSessions } from '@/lib/session';
import { listOwnProgress } from '@/server/catch-up-plan';
import { requireRole } from '@/server/session';
import { listSessions } from '@/server/sessions';
import { createSupabaseServerClient } from '@/server/supabase';
import { listTopics, type Topic } from '@/server/topics';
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

/** Plandaki ilk bitmemiş ünite (telafi planı). Sorgulardan biri başarısızsa null; dersler yine görünür. */
async function loadGoal(studentId: string): Promise<DailyGoal<Topic> | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const [topics, progress] = await Promise.all([listTopics(supabase), listOwnProgress(supabase, studentId)]);
    return topics && progress ? pickDailyGoal(topics, progress) : null;
  } catch {
    return null;
  }
}

/** Öğrencinin Bugün sayfası: karşılama, günlük hedef ve yaklaşan dersler ("Derse katıl" yeni sekmede açılır). */
export default async function StudentTodayPage() {
  const user = await requireRole('ogrenci');
  const [goal, upcoming] = await Promise.all([loadGoal(user.id), loadUpcoming(new Date())]);
  const text = tr.studentToday;

  return (
    <AppShell appRole="ogrenci" currentPath="/ogrenci/bugun">
      <div className={styles.page}>
        <SectionHeader level={1} title={tr.auth.welcome(user.display_name)} />
        <DailyGoalSection goal={goal} />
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
        <SignOutButton />
      </div>
    </AppShell>
  );
}
