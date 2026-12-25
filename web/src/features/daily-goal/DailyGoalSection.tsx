import { Banner } from '@/components/Banner';
import { ButtonLink } from '@/components/Button';
import { RadioCard, RadioCardGroup } from '@/components/RadioCard';
import { SectionHeader } from '@/components/SectionHeader';
import { EbaLink } from '@/features/plan/EbaLink';
import type { DailyGoal } from '@/lib/daily-goal';
import type { Topic } from '@/server/topics';
import { tr } from '@/strings/tr';

import styles from './DailyGoalSection.module.css';

const text = tr.dailyGoal;

/**
 * "Bugün nasıl hissediyorsun?" ve iki hedef.
 *
 * Cevap bir çocuğun sağlığı hakkında bilgi verir, bu yüzden tarayıcıdan HİÇ çıkmaz: iki hedef de sunucuda çizilir,
 * hangisinin görüneceğine CSS karar verir (`:has(input:checked)`). Form, `?his=...` adresi, istemci kodu, çerez ya
 * da localStorage YOKTUR; adres olsaydı cevap sunucu loglarına ve tarayıcı geçmişine düşerdi. `autoComplete="off"`,
 * bazı tarayıcıların sayfa yenilenince seçimi geri getirmesini önler. JavaScript olmadan da çalışır.
 */
function UnitGoal({ topic }: { topic: Topic }) {
  const ebaUrl = topic.eba_url ?? topic.eba_start_url;
  const ebaLink = ebaUrl ? (
    <EbaLink href={ebaUrl} unit={topic.title}>
      {tr.studentPlan.ebaUnit}
    </EbaLink>
  ) : null;

  return (
    <div className={styles.chooser}>
      <p className={styles.unit}>{text.unit(topic.title)}</p>
      <RadioCardGroup legend={text.question}>
        <p className={styles.help}>{text.questionHelp}</p>
        <RadioCard name="his" value="iyi" title={text.good.choice} autoComplete="off" />
        <RadioCard name="his" value="yorgun" title={text.tired.choice} autoComplete="off" />
      </RadioCardGroup>

      <div className={styles.goodGoal} data-testid="hedef-iyi">
        <h3 className={styles.goalTitle}>{text.good.title}</h3>
        <ol className={styles.steps}>
          <li>
            <p className={styles.step}>{text.good.watch}</p>
            {ebaLink}
          </li>
          <li>
            <p className={styles.step}>{text.good.solve}</p>
          </li>
          <li>
            <p className={styles.step}>{text.good.ask}</p>
            <ButtonLink href="/ogrenci/sorular" variant="text">
              {text.good.askLink}
            </ButtonLink>
          </li>
        </ol>
        <p className={styles.note}>{text.good.note}</p>
      </div>

      <div className={styles.tiredGoal} data-testid="hedef-yorgun">
        <h3 className={styles.goalTitle}>{text.tired.title}</h3>
        <p className={styles.step}>{text.tired.review}</p>
        {ebaLink}
        <p className={styles.note}>{text.tired.enough}</p>
      </div>
    </div>
  );
}

/** Bugün sayfasındaki günlük hedef. `goal` null ise plan yüklenememiştir. */
export function DailyGoalSection({ goal }: { goal: DailyGoal<Topic> | null }) {
  return (
    <section className={styles.section} aria-labelledby="bugunku-hedefin">
      <SectionHeader id="bugunku-hedefin" title={text.title} />
      {goal === null ? (
        <Banner tone="error">{text.loadError}</Banner>
      ) : goal.kind === 'unit' ? (
        <UnitGoal topic={goal.topic} />
      ) : (
        <>
          <p className={styles.step}>{goal.kind === 'no-plan' ? text.noPlan : text.finished}</p>
          <div>
            <ButtonLink href="/ogrenci/plan" variant={goal.kind === 'no-plan' ? 'primary' : 'text'}>
              {goal.kind === 'no-plan' ? text.noPlanLink : text.finishedLink}
            </ButtonLink>
          </div>
        </>
      )}
    </section>
  );
}
