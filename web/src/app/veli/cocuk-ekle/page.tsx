import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { requireRole } from '@/server/session';
import { tr } from '@/strings/tr';

import styles from '../../giris/page.module.css';

import { AddChildWizard } from './AddChildWizard';

export const metadata: Metadata = { title: tr.child.title };

/** Çocuk hesabı ekleme (docs/ekran-akislari.md V2). Yalnızca aktif veli açabilir; asıl denetim veritabanındadır. */
export default async function AddChildPage() {
  await requireRole('veli');
  return (
    <AppShell appRole="veli">
      <div className={styles.layout}>
        <h1 className={styles.title}>{tr.child.title}</h1>
        <p className={styles.intro}>{tr.child.intro}</p>
        <AddChildWizard />
      </div>
    </AppShell>
  );
}
