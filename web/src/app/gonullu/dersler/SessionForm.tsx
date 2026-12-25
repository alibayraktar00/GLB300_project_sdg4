'use client';

import { useActionState, useId } from 'react';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { FieldError } from '@/features/questions/FieldError';
import styles from '@/features/sessions/sessions.module.css';
import { cx } from '@/lib/cx';
import { DEFAULT_DURATION, MAX_DURATION, MAX_MEETING_URL_LENGTH, MIN_DURATION, type SessionField } from '@/lib/session';
import type { AssignedStudent } from '@/server/sessions';
import { tr } from '@/strings/tr';

import { addSession, type AddSessionState } from './actions';

/**
 * Yeni ders formu: öğrenci, tarih, saat (Türkiye saati), süre ve Meet/Zoom bağlantısı. Hatalar alanın altında
 * yazar ve alana `aria-describedby` ile bağlanır. Tarayıcı doğrulaması kapalıdır (noValidate): mesajlar Türkçe ve
 * tutarlı olsun diye sunucudan gelir.
 */
export function SessionForm({ students, minDate }: { students: AssignedStudent[]; minDate: string }) {
  const [state, formAction, pending] = useActionState(addSession, null as AddSessionState);
  const id = useId();
  const text = tr.tutorSessions;
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  /** Alanın kimliği, açıklama ve hata bağları. */
  function field(name: SessionField, help?: string) {
    const error = errors[name];
    const describedBy = [help ? `${id}-${name}-yardim` : null, error ? `${id}-${name}-hata` : null].filter(Boolean);
    return {
      inputProps: {
        id: `${id}-${name}`,
        name,
        className: cx(styles.input, error && styles.invalid),
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy.length > 0 ? describedBy.join(' ') : undefined,
      },
      label: (children: string) => (
        <label htmlFor={`${id}-${name}`} className={styles.label}>
          {children}
        </label>
      ),
      after: (
        <>
          {help ? (
            <p id={`${id}-${name}-yardim`} className={styles.help}>
              {help}
            </p>
          ) : null}
          {error ? <FieldError id={`${id}-${name}-hata`}>{error}</FieldError> : null}
        </>
      ),
    };
  }

  const student = field('student');
  const date = field('date');
  const time = field('time', text.timeHelp);
  const duration = field('duration', text.durationHelp);
  const link = field('link', text.linkHelp);

  return (
    <form action={formAction} className={styles.form} noValidate>
      {state?.formError ? <Banner tone="error">{state.formError}</Banner> : null}
      {state?.sent ? <Banner tone="success">{text.sent}</Banner> : null}

      <div className={styles.field}>
        {student.label(text.student)}
        {/* select'in varsayılan seçimi yalnızca ilk çizimde yazılır; hatadan sonra seçim kaybolmasın diye yeniden çizilir. */}
        <select key={values.student ?? ''} {...student.inputProps} required defaultValue={values.student ?? ''}>
          <option value="" disabled>
            {text.studentPlaceholder}
          </option>
          {students.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
        {student.after}
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          {date.label(text.date)}
          <input {...date.inputProps} type="date" required min={minDate} defaultValue={values.date} />
          {date.after}
        </div>
        <div className={styles.field}>
          {time.label(text.time)}
          <input {...time.inputProps} type="time" required step={300} defaultValue={values.time} />
          {time.after}
        </div>
      </div>

      <div className={styles.field}>
        {duration.label(text.duration)}
        <input
          {...duration.inputProps}
          type="number"
          inputMode="numeric"
          required
          min={MIN_DURATION}
          max={MAX_DURATION}
          step={5}
          defaultValue={values.duration ?? DEFAULT_DURATION}
        />
        {duration.after}
      </div>

      <div className={styles.field}>
        {link.label(text.link)}
        <input
          {...link.inputProps}
          type="url"
          inputMode="url"
          required
          autoComplete="off"
          spellCheck={false}
          maxLength={MAX_MEETING_URL_LENGTH}
          defaultValue={values.link}
        />
        {link.after}
      </div>

      <Button type="submit" icon="check" loading={pending}>
        {pending ? text.sending : text.submit}
      </Button>
    </form>
  );
}
