import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { SessionList } from '@/features/sessions/SessionList';
import styles from '@/features/sessions/sessions.module.css';
import { formatPercent } from '@/lib/format';
import { attendance, istanbulToday, type Session, splitSessions } from '@/lib/session';
import { requireRole } from '@/server/session';
import { type AssignedStudent, listAssignedStudents, listSessions } from '@/server/sessions';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

import { setSessionStatus } from './actions';
import { SessionForm } from './SessionForm';

export const metadata: Metadata = { title: tr.tutorSessions.title };

const text = tr.tutorSessions;

/** Atanmış öğrenciler ve dersler (RLS: gönüllü yalnızca atandığı öğrencilerle kendi derslerini görür). */
async function loadPage(tutorId: string): Promise<{ students: AssignedStudent[]; sessions: Session[] } | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const [students, sessions] = await Promise.all([listAssignedStudents(supabase, tutorId), listSessions(supabase)]);
    return students && sessions ? { students, sessions } : null;
  } catch {
    return null;
  }
}

/** Geçmiş dersin altında "Ders yapıldı mı?" ve iki aç/kapa düğmesi; seçili olan aria-pressed. */
function StatusButtons({ session }: { session: Session }) {
  return (
    <form action={setSessionStatus}>
      <input type="hidden" name="session" value={session.id} />
      <fieldset className={styles.statusGroup}>
        <legend className={styles.statusLegend}>{text.statusQuestion}</legend>
        <Button
          type="submit"
          name="status"
          value="yapildi"
          variant="secondary"
          icon={session.status === 'yapildi' ? 'check_circle' : 'radio_button_unchecked'}
          aria-pressed={session.status === 'yapildi'}
        >
          {text.markDone}
        </Button>
        <Button
          type="submit"
          name="status"
          value="yapilmadi"
          variant="secondary"
          icon={session.status === 'yapilmadi' ? 'check_circle' : 'radio_button_unchecked'}
          aria-pressed={session.status === 'yapilmadi'}
        >
          {text.markMissed}
        </Button>
      </fieldset>
    </form>
  );
}

type PageProps = { searchParams: Promise<{ hata?: string | string[] }> };

/**
 * Gönüllünün Dersler sayfası: katılım oranı, yeni ders formu, yaklaşan dersler ve geçmiş dersler (her birinde
 * "Yapıldı / Yapılmadı"). Dersler platform dışında (Meet/Zoom) yapılır; burada yalnızca plan ve sonuç tutulur.
 */
export default async function TutorSessionsPage({ searchParams }: PageProps) {
  const user = await requireRole('gonullu');
  const [data, { hata }] = await Promise.all([loadPage(user.id), searchParams]);
  const now = new Date();

  let content;
  if (data === null) {
    content = <ErrorState />;
  } else if (data.students.length === 0 && data.sessions.length === 0) {
    content = <EmptyState title={text.noStudentsTitle} message={text.noStudentsMessage} />;
  } else {
    const names = new Map(data.students.map((student) => [student.id, student.name]));
    const studentName = (id: string) => names.get(id);
    const { upcoming, past } = splitSessions(data.sessions, now);
    const { done, total, fraction } = attendance(data.sessions);

    content = (
      <>
        {hata ? <Banner tone="error">{text.errors.unavailable}</Banner> : null}
        <p className={styles.attendance}>
          {total === 0 ? text.attendanceNone : text.attendance(done, total, formatPercent(fraction))}
        </p>

        {data.students.length > 0 ? (
          <section className={styles.section} aria-labelledby="yeni-ders">
            <SectionHeader id="yeni-ders" title={text.formTitle} />
            <SessionForm students={data.students} minDate={istanbulToday(now)} />
          </section>
        ) : null}

        <section className={styles.section} aria-labelledby="yaklasan-dersler">
          <SectionHeader id="yaklasan-dersler" title={text.upcomingTitle} />
          {upcoming.length === 0 ? (
            <p className={styles.empty}>{text.upcomingEmpty}</p>
          ) : (
            <SessionList sessions={upcoming} studentName={studentName} linkLabel={tr.sessionCard.openLink} />
          )}
        </section>

        <section className={styles.section} aria-labelledby="gecmis-dersler">
          <SectionHeader id="gecmis-dersler" title={text.pastTitle} />
          {past.length === 0 ? (
            <p className={styles.empty}>{text.pastEmpty}</p>
          ) : (
            <SessionList
              sessions={past}
              studentName={studentName}
              linkLabel={null}
              showStatus
              renderActions={(session) => <StatusButtons session={session} />}
            />
          )}
        </section>
      </>
    );
  }

  return (
    <AppShell appRole="gonullu" currentPath="/gonullu/dersler">
      <div className={styles.page}>
        <SectionHeader level={1} title={text.title} subtitle={text.intro} />
        {content}
      </div>
    </AppShell>
  );
}
