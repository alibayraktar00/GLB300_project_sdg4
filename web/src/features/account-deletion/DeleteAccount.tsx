'use client';

import { useActionState, useId } from 'react';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { TextField } from '@/components/TextField';
import { tr } from '@/strings/tr';

import { deleteChildAccount, deleteParentAccount } from './actions';
import styles from './DeleteAccount.module.css';

const text = tr.accountDeletion;

type DeleteAccountProps =
  /** Bir çocuğun hesabı. */
  | { child: { id: string; nickname: string } }
  /** Velinin kendi hesabı ve bütün çocuklarının hesapları. */
  | { child?: undefined };

/**
 * Hesap silme: açılır bölüm (yerel `<details>`), silinecekler listesi, "geri alınamaz" uyarısı ve "SİL" yazma onayı.
 * Yanlışlıkla silmeyi önlemek için form kapalı başlar. JavaScript olmadan da çalışır.
 */
export function DeleteAccount({ child }: DeleteAccountProps) {
  const [state, formAction, pending] = useActionState(child ? deleteChildAccount : deleteParentAccount, null);
  const listId = useId();
  const copy = child ? text.child : text.parent;

  return (
    <details className={styles.details} open={state ? true : undefined}>
      <summary className={styles.summary}>
        <Icon name="chevron_right" className={styles.marker} />
        <span>
          {copy.title}
          {child ? <span className="sr-only">{` ${text.child.context(child.nickname)}`}</span> : null}
        </span>
      </summary>

      <form action={formAction} className={styles.form} noValidate>
        {state?.formError ? <Banner tone="error">{state.formError}</Banner> : null}
        {child ? <input type="hidden" name="child" value={child.id} /> : null}
        <p id={listId} className={styles.lead}>
          {child ? text.child.lead(child.nickname) : text.parent.lead}
        </p>
        <ul aria-labelledby={listId} className={styles.list}>
          {copy.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className={styles.warning}>
          <Icon name="warning" />
          <strong>{text.irreversible}</strong>
        </p>
        <TextField
          label={text.confirmLabel}
          name="confirm"
          required
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          error={state?.confirmError}
        />
        <Button type="submit" variant="secondary" loading={pending}>
          {pending ? text.deleting : copy.submit}
        </Button>
      </form>
    </details>
  );
}
