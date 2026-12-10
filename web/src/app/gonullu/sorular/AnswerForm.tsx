'use client';

import { useActionState, useId } from 'react';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { FieldError } from '@/features/questions/FieldError';
import styles from '@/features/questions/questions.module.css';
import { MAX_ANSWER_LENGTH } from '@/lib/answer';
import { cx } from '@/lib/cx';
import { tr } from '@/strings/tr';

import { answerQuestion, type AnswerState } from './actions';

/** Bir sorunun altındaki cevap formu. Hatırlatma ("çözüm adımlarını yaz") alanın açıklamasıdır. */
export function AnswerForm({ questionId }: { questionId: string }) {
  const [state, formAction, pending] = useActionState(answerQuestion, null as AnswerState);
  const id = useId();
  const text = tr.tutorQuestions;
  const describedBy = [`${id}-hatirlatma`, state?.bodyError ? `${id}-hata` : null].filter(Boolean).join(' ');

  return (
    <form action={formAction} className={styles.form} noValidate>
      {state?.formError ? <Banner tone="error">{state.formError}</Banner> : null}
      {state?.sent ? <Banner tone="success">{text.sent}</Banner> : null}
      <input type="hidden" name="question_id" value={questionId} />
      <div className={styles.field}>
        <label htmlFor={`${id}-cevap`} className={styles.label}>
          {text.answer}
        </label>
        <p id={`${id}-hatirlatma`} className={styles.help}>
          {text.reminder}
        </p>
        <textarea
          id={`${id}-cevap`}
          name="body"
          rows={6}
          required
          maxLength={MAX_ANSWER_LENGTH}
          className={cx(styles.input, state?.bodyError && styles.invalid)}
          aria-invalid={state?.bodyError ? true : undefined}
          aria-describedby={describedBy}
        />
        {state?.bodyError ? <FieldError id={`${id}-hata`}>{state.bodyError}</FieldError> : null}
      </div>
      <Button type="submit" variant="secondary" icon="check" loading={pending}>
        {pending ? text.sending : text.submit}
      </Button>
    </form>
  );
}
