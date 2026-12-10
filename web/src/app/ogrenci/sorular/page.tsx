import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { QuestionCard } from '@/features/questions/QuestionCard';
import styles from '@/features/questions/questions.module.css';
import { listQuestions, type Question } from '@/server/questions';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

import { QuestionForm } from './QuestionForm';

export const metadata: Metadata = { title: tr.nav.questions };

/** Soruları okur; Supabase ayarlı değilse ya da sorgu başarısızsa null. */
async function loadQuestions(studentId: string): Promise<Question[] | null> {
  try {
    return await listQuestions(await createSupabaseServerClient(), { studentId });
  } catch {
    return null;
  }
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
                <QuestionCard key={question.id} question={question} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
