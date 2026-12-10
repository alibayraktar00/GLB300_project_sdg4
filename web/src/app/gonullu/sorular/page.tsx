import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { QuestionCard } from '@/features/questions/QuestionCard';
import styles from '@/features/questions/questions.module.css';
import { type Answer, listQuestions, type Question } from '@/server/questions';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

import { AnswerForm } from './AnswerForm';

export const metadata: Metadata = { title: tr.tutorQuestions.title };

/** RLS yalnızca gönüllüye atanmış öğrencilerin sorularını verir. Sorgu başarısızsa null. */
async function loadQuestions(): Promise<Question[] | null> {
  try {
    return await listQuestions(await createSupabaseServerClient());
  } catch {
    return null;
  }
}

/**
 * Gönüllünün soruları: kendisine atanmış öğrencilerin soruları (en yenisi önce), fotoğraf, not, var olan cevaplar
 * ve her sorunun altında cevap formu. Yalnızca aktif gönüllü açabilir (`requireRole`; RLS de aynı kuralı uygular).
 */
export default async function TutorQuestionsPage() {
  const user = await requireRole('gonullu');
  const questions = await loadQuestions();
  const text = tr.tutorQuestions;
  const card = tr.questionCard;

  function answerTitle(answer: Answer): string {
    if (answer.tutor_id === null) return card.formerTutor;
    return answer.tutor_id === user.id ? card.ownAnswer : card.otherTutor;
  }

  return (
    <AppShell appRole="gonullu" currentPath="/gonullu/sorular">
      <div className={styles.page}>
        <SectionHeader level={1} title={text.title} subtitle={text.intro} />
        {questions === null ? (
          <ErrorState />
        ) : questions.length === 0 ? (
          <EmptyState title={text.emptyTitle} message={text.emptyMessage} />
        ) : (
          <ul className={styles.list}>
            {questions.map((question) => (
              <QuestionCard key={question.id} question={question} answerTitle={answerTitle}>
                <AnswerForm questionId={question.id} />
              </QuestionCard>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
