import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { formatDateTime } from '@/lib/format';
import { listStudentQuestions, type StudentQuestion } from '@/server/questions';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

import styles from './page.module.css';
import { QuestionForm } from './QuestionForm';

export const metadata: Metadata = { title: tr.nav.questions };

/** Soruları okur; Supabase ayarlı değilse ya da sorgu başarısızsa null. */
async function loadQuestions(studentId: string): Promise<StudentQuestion[] | null> {
  try {
    return await listStudentQuestions(await createSupabaseServerClient(), studentId);
  } catch {
    return null;
  }
}

function QuestionItem({ question }: { question: StudentQuestion }) {
  const text = tr.studentQuestions;
  return (
    <li className={styles.item}>
      <p className={styles.meta}>
        <span className={question.status === 'cevaplandi' ? styles.answered : styles.waiting}>
          {text.status[question.status]}
        </span>
        <span>{text.sentAt(formatDateTime(question.created_at))}</span>
      </p>
      {question.photo_url ? (
        // İmzalı adres kısa ömürlüdür ve her istekte değişir; next/image önbelleği burada işe yaramaz.
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.photo} src={question.photo_url} alt={text.photoAlt} referrerPolicy="no-referrer" />
      ) : (
        <p className={styles.help}>{text.photoMissing}</p>
      )}
      {question.note ? <p className={styles.note}>{question.note}</p> : null}
      {question.answers.map((answer) => (
        <section key={answer.id} className={styles.answer}>
          <h3 className={styles.answerTitle}>{text.answerTitle}</h3>
          <p className={styles.note}>{answer.body}</p>
        </section>
      ))}
    </li>
  );
}

/**
 * Öğrencinin soruları: fotoğrafla yeni soru gönderme formu ve gönderilmiş soruların listesi (durum ve cevap).
 */
export default async function StudentQuestionsPage() {
  const user = await requireRole('ogrenci');
  const questions = await loadQuestions(user.id);
  const text = tr.studentQuestions;

  return (
    <AppShell appRole="ogrenci" currentPath="/ogrenci/sorular">
      <div className={styles.page}>
        <SectionHeader level={1} title={text.title} subtitle={text.intro} />
        <section className={styles.section} aria-labelledby="yeni-soru">
          <h2 id="yeni-soru" className={styles.sectionTitle}>
            {text.formTitle}
          </h2>
          <QuestionForm />
        </section>
        <section className={styles.section} aria-labelledby="sorular">
          <h2 id="sorular" className={styles.sectionTitle}>
            {text.listTitle}
          </h2>
          {questions === null ? (
            <ErrorState />
          ) : questions.length === 0 ? (
            <EmptyState title={text.emptyTitle} message={text.emptyMessage} />
          ) : (
            <ul className={styles.list}>
              {questions.map((question) => (
                <QuestionItem key={question.id} question={question} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
