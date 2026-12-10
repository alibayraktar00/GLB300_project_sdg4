'use client';

import { useActionState, useId } from 'react';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { cx } from '@/lib/cx';
import { reencodePhoto } from '@/lib/photo-reencode';
import { MAX_NOTE_LENGTH, PHOTO_ACCEPT } from '@/lib/question-photo';
import { tr } from '@/strings/tr';

import { sendQuestion, type SendQuestionState } from './actions';
import styles from './page.module.css';

function FieldError({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className={styles.error}>
      <Icon name="error" size="sm" />
      <span>{children}</span>
    </p>
  );
}

/**
 * Fotoğrafı tarayıcıda yeniden kodlar (EXIF ve konum bilgisi silinir, en çok 1600 px JPEG), sonra sunucu eylemini
 * çağırır. Fotoğraf açılamazsa özgün dosya gönderilmez, alanın altında hata gösterilir. Fotoğraf seçilmemişse
 * form olduğu gibi gider; "fotoğraf seç" hatasını sunucu verir.
 */
export async function prepareAndSend(previous: SendQuestionState, formData: FormData): Promise<SendQuestionState> {
  const photo = formData.get('photo');
  if (photo instanceof Blob && photo.size > 0) {
    try {
      formData.set('photo', await reencodePhoto(photo));
    } catch {
      return { fieldErrors: { photo: tr.studentQuestions.errors.photoUnreadable } };
    }
  }
  return sendQuestion(previous, formData);
}

/** Soru gönderme formu: fotoğraf (zorunlu), gizlilik uyarısı ve kısa not (isteğe bağlı). */
export function QuestionForm() {
  const [state, formAction, pending] = useActionState(prepareAndSend, null as SendQuestionState);
  const id = useId();
  const text = tr.studentQuestions;
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      {state?.formError ? <Banner tone="error">{state.formError}</Banner> : null}
      {state?.sent ? <Banner tone="success">{text.sent}</Banner> : null}

      <Banner tone="warning">{text.privacyHint}</Banner>

      <div className={styles.field}>
        <label htmlFor={`${id}-foto`} className={styles.label}>
          {text.photo}
        </label>
        <input
          id={`${id}-foto`}
          name="photo"
          type="file"
          accept={PHOTO_ACCEPT}
          required
          className={cx(styles.input, errors.photo && styles.invalid)}
          aria-invalid={errors.photo ? true : undefined}
          aria-describedby={[`${id}-foto-yardim`, errors.photo ? `${id}-foto-hata` : null].filter(Boolean).join(' ')}
        />
        <p id={`${id}-foto-yardim`} className={styles.help}>
          {text.photoHelp}
        </p>
        {errors.photo ? <FieldError id={`${id}-foto-hata`}>{errors.photo}</FieldError> : null}
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-not`} className={styles.label}>
          {text.note}
          <span className={styles.optional}>{` (${tr.form.optional})`}</span>
        </label>
        <textarea
          id={`${id}-not`}
          name="note"
          rows={3}
          maxLength={MAX_NOTE_LENGTH}
          className={cx(styles.input, errors.note && styles.invalid)}
          aria-invalid={errors.note ? true : undefined}
          aria-describedby={[`${id}-not-yardim`, errors.note ? `${id}-not-hata` : null].filter(Boolean).join(' ')}
        />
        <p id={`${id}-not-yardim`} className={styles.help}>
          {text.noteHelp}
        </p>
        {errors.note ? <FieldError id={`${id}-not-hata`}>{errors.note}</FieldError> : null}
      </div>

      <Button type="submit" expand icon="check" loading={pending}>
        {pending ? text.sending : text.submit}
      </Button>
    </form>
  );
}
