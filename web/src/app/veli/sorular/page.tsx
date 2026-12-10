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

export const metadata: Metadata = { title: tr.nav.questions };

type Loaded = { questions: Question[]; nicknames: Map<string, string> };

/**
 * Velinin çocuklarının soruları ve rumuzları. RLS: veli yalnızca kendi çocuklarının sorularını, cevaplarını,
 * fotoğraflarını ve profillerini okur. Sorgulardan biri başarısızsa null.
 */
async function load(): Promise<Loaded | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const [questions, children] = await Promise.all([
      listQuestions(supabase),
      supabase.from('students').select('profile_id, profile:profiles!students_profile_id_fkey(display_name)'),
    ]);
    if (questions === null || children.error || !children.data) return null;
    const nicknames = new Map<string, string>();
    for (const row of children.data) {
      const profile = Array.isArray(row.profile) ? row.profile[0] : row.profile;
      if (profile?.display_name) nicknames.set(String(row.profile_id), String(profile.display_name));
    }
    return { questions, nicknames };
  } catch {
    return null;
  }
}

/** Veli: çocuklarının soruları, fotoğrafları ve cevapları; yalnızca okunur. */
export default async function GuardianQuestionsPage() {
  await requireRole('veli');
  const loaded = await load();
  const text = tr.guardianQuestions;

  return (
    <AppShell appRole="veli" currentPath="/veli/sorular">
      <div className={styles.page}>
        <SectionHeader level={1} title={text.title} subtitle={text.intro} />
        {loaded === null ? (
          <ErrorState />
        ) : loaded.questions.length === 0 ? (
          <EmptyState title={text.emptyTitle} message={text.emptyMessage} />
        ) : (
          <ul className={styles.list}>
            {loaded.questions.map((question) => {
              const nickname = loaded.nicknames.get(question.student_id);
              return (
                <QuestionCard
                  key={question.id}
                  question={question}
                  byline={nickname ? text.childLabel(nickname) : undefined}
                />
              );
            })}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
