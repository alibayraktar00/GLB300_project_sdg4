import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { Banner } from '@/components/Banner';
import { Button, ButtonLink } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { planProgress, type TopicProgress } from '@/lib/catch-up-plan';
import { formatPercent } from '@/lib/format';
import { listOwnProgress } from '@/server/catch-up-plan';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { listTopics, type Topic } from '@/server/topics';
import { tr } from '@/strings/tr';

import { saveMissedTopics, setTopicDone } from './actions';
import styles from './page.module.css';

export const metadata: Metadata = { title: tr.nav.plan };

const text = tr.studentPlan;

/** Üniteleri ve öğrencinin plan satırlarını okur; Supabase ayarlı değilse ya da sorgulardan biri başarısızsa null. */
async function loadPlan(studentId: string): Promise<{ topics: Topic[]; progress: TopicProgress[] } | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const [topics, progress] = await Promise.all([listTopics(supabase), listOwnProgress(supabase, studentId)]);
    return topics && progress ? { topics, progress } : null;
  } catch {
    return null;
  }
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Dış bağlantı (EBA): yeni sekmede açılır; ekran okuyucu ünite adını ve yeni sekmeyi de duyar. */
function EbaLink({ href, unit, children }: { href: string; unit: string; children: string }) {
  return (
    <ButtonLink href={href} external target="_blank" variant="text" icon="open_in_new">
      {children}
      <span className="sr-only">{` ${text.linkContext(unit)}`}</span>
    </ButtonLink>
  );
}

/** 1. adım: "Hangi konuları kaçırdın?" Tüm üniteler müfredat sırasıyla; şu an plandakiler işaretli gelir. */
function ChooseTopics({
  topics,
  missedIds,
  error,
  hasPlan,
}: {
  topics: Topic[];
  missedIds: ReadonlySet<number>;
  error: string | null;
  hasPlan: boolean;
}) {
  return (
    <form action={saveMissedTopics} className={styles.form}>
      {error ? <Banner tone="error">{error}</Banner> : null}
      <fieldset className={styles.fieldset} aria-describedby="konular-yardim">
        <legend className={styles.legend}>
          <h2 className={styles.legendTitle}>{text.chooseTitle}</h2>
        </legend>
        <p id="konular-yardim" className={styles.help}>
          {text.chooseHelp}
        </p>
        <ul className={styles.choices}>
          {topics.map((topic) => (
            <li key={topic.id}>
              <label className={styles.choice}>
                <input
                  type="checkbox"
                  name="topic"
                  value={topic.id}
                  defaultChecked={missedIds.has(topic.id)}
                  className={styles.checkbox}
                />
                <span>{topic.title}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <div className={styles.actions}>
        <Button type="submit" expand>
          {text.save}
        </Button>
        {hasPlan ? (
          <ButtonLink href="/ogrenci/plan" variant="text" icon="arrow_back">
            {text.backToPlan}
          </ButtonLink>
        ) : null}
      </div>
    </form>
  );
}

/** 2. adım: yalnızca kaçırılan üniteler, sırasıyla; her birinde EBA bağlantıları, not ve "Bitirdim". */
function PlanList({ topics, progress, error }: { topics: Topic[]; progress: TopicProgress[]; error: string | null }) {
  const completed = new Map(progress.map((row) => [row.topic_id, row.completed_at !== null]));
  const { done, total, fraction } = planProgress(progress);

  return (
    <>
      {error ? <Banner tone="error">{error}</Banner> : null}
      <div className={styles.summary}>
        <ProgressBar
          value={fraction}
          label={text.progressLabel}
          caption={text.progress(done, total, formatPercent(fraction))}
        />
        <div>
          <ButtonLink href="/ogrenci/plan?adim=konular" variant="text">
            {text.changeTopics}
          </ButtonLink>
        </div>
      </div>

      <ol className={styles.list}>
        {topics.map((topic) => {
          const isDone = completed.get(topic.id) === true;
          return (
            <li key={topic.id} className={styles.item}>
              <h2 id={`konu-${topic.id}`} className={styles.unit}>
                {topic.title}
              </h2>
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
              <p className={styles.note}>
                <Icon name="info" className={styles.noteIcon} />
                <span>{text.tiredNote}</span>
              </p>
              <form action={setTopicDone}>
                <input type="hidden" name="topic" value={topic.id} />
                <input type="hidden" name="done" value={isDone ? '0' : '1'} />
                <Button
                  type="submit"
                  variant="secondary"
                  icon={isDone ? 'check_circle' : 'radio_button_unchecked'}
                  aria-pressed={isDone}
                >
                  {text.done}
                  <span className="sr-only">{` ${text.doneContext(topic.title)}`}</span>
                </Button>
              </form>
            </li>
          );
        })}
      </ol>
    </>
  );
}

type PageProps = { searchParams: Promise<{ adim?: string | string[]; hata?: string | string[] }> };

/**
 * Öğrencinin kişisel telafi planı. Plan boşsa ya da adres `?adim=konular` ise 1. adım (kaçırılan üniteleri
 * seçme), değilse 2. adım (plan ve ilerleme) gösterilir.
 */
export default async function StudentPlanPage({ searchParams }: PageProps) {
  const user = await requireRole('ogrenci');
  const [plan, params] = await Promise.all([loadPlan(user.id), searchParams]);

  const errorCode = first(params.hata);
  const error =
    errorCode === 'secim' ? text.errors.noneSelected : errorCode === 'kayit' ? text.errors.unavailable : null;

  let content;
  let subtitle: string | undefined;
  if (plan === null) {
    content = <ErrorState />;
  } else if (plan.topics.length === 0) {
    content = <EmptyState title={text.emptyTitle} message={text.emptyMessage} />;
  } else {
    const topicIds = new Set(plan.topics.map((topic) => topic.id));
    // Yalnızca listede olan üniteler (ünite silinmiş olsa bile sayım tutarlı kalır).
    const planned = plan.progress.filter((row) => row.missed && topicIds.has(row.topic_id));
    const missedIds = new Set(planned.map((row) => row.topic_id));
    const choosing = first(params.adim) === 'konular' || planned.length === 0;
    subtitle = choosing ? text.chooseIntro : text.planIntro;
    content = choosing ? (
      <ChooseTopics topics={plan.topics} missedIds={missedIds} error={error} hasPlan={planned.length > 0} />
    ) : (
      <PlanList topics={plan.topics.filter((topic) => missedIds.has(topic.id))} progress={planned} error={error} />
    );
  }

  return (
    <AppShell appRole="ogrenci" currentPath="/ogrenci/plan">
      <div className={styles.page}>
        <SectionHeader level={1} title={text.title} subtitle={subtitle} />
        {content}
      </div>
    </AppShell>
  );
}
