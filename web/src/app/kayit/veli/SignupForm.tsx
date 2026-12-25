'use client';

import Link from 'next/link';
import { useActionState } from 'react';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Switch } from '@/components/Switch';
import { TextField } from '@/components/TextField';
import { tr } from '@/strings/tr';

import { registerGuardian, type SignupState } from './actions';
import styles from './SignupForm.module.css';

/** Onaylanan metne bağlantı. Yeni sekmede açılır; formda yazılanlar kaybolmaz. */
function LegalLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} target="_blank">
      {children}
    </Link>
  );
}

/**
 * Veli kaydı formu: hesap bilgileri ve iki onay ("Okudum, anladım"; "kabul ediyorum" denmez, varsayılan kapalı).
 * JavaScript olmadan da çalışır. Kayıttan sonra e-posta doğrulaması gerekiyorsa "e-postanı kontrol et" gösterilir.
 * Çocuğa ait açık rıza bu formda DEĞİL, çocuk eklenirken ayrıca alınır.
 */
export function SignupForm() {
  const [state, action, pending] = useActionState(registerGuardian, null as SignupState);

  if (state?.phase === 'check-email') {
    return (
      <div className={styles.form} role="status">
        <h2 className={styles.subtitle}>{tr.signup.checkEmailTitle}</h2>
        <p className={styles.text}>{tr.signup.checkEmailBody(state.email)}</p>
      </div>
    );
  }

  const errors = state?.phase === 'form' ? state : null;
  // Gönderimden sonra form sıfırlanır; değerler sunucudan dönen durumdan geri yüklenir (şifre hariç).
  const values = errors?.values;
  return (
    <form action={action} className={styles.form} noValidate>
      {errors?.formError ? <Banner tone="error">{errors.formError}</Banner> : null}
      <TextField
        label={tr.signup.name}
        help={tr.signup.nameHelp}
        name="name"
        type="text"
        autoComplete="name"
        defaultValue={values?.name}
        required
        error={errors?.fieldErrors?.name}
      />
      <TextField
        label={tr.auth.email}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={values?.email}
        required
        error={errors?.fieldErrors?.email}
      />
      <TextField
        label={tr.signup.password}
        help={tr.signup.passwordHelp}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        error={errors?.fieldErrors?.password}
      />
      <div className={styles.consents}>
        <Switch
          name="readNotice"
          label={tr.signup.readNotice}
          help={<LegalLink href="/gizlilik">{tr.signup.noticeLink}</LegalLink>}
          defaultChecked={values?.readNotice}
        />
        {errors?.fieldErrors?.readNotice ? <p className={styles.error}>{errors.fieldErrors.readNotice}</p> : null}
        <Switch
          name="readTerms"
          label={tr.signup.readTerms}
          help={<LegalLink href="/kosullar">{tr.signup.termsLink}</LegalLink>}
          defaultChecked={values?.readTerms}
        />
        {errors?.fieldErrors?.readTerms ? <p className={styles.error}>{errors.fieldErrors.readTerms}</p> : null}
      </div>
      <Button type="submit" expand loading={pending}>
        {tr.signup.submit}
      </Button>
    </form>
  );
}
