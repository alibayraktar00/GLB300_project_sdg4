import type { Metadata } from 'next';

import { AppShell } from '@/components/AppShell';
import { Banner } from '@/components/Banner';
import { ButtonLink } from '@/components/Button';
import { Card, CardContent } from '@/components/Card';
import { SectionHeader } from '@/components/SectionHeader';
import { SignOutButton } from '@/components/SignOutButton';
import { StateView } from '@/components/StateViews';
import { DeleteAccount } from '@/features/account-deletion/DeleteAccount';
import type { PlanProgress } from '@/lib/catch-up-plan';
import { formatPercent } from '@/lib/format';
import { listChildrenProgress } from '@/server/catch-up-plan';
import { requireRole } from '@/server/session';
import { createSupabaseServerClient } from '@/server/supabase';
import { tr } from '@/strings/tr';

import styles from './page.module.css';

export const metadata: Metadata = { title: tr.nav.guardianHome };

type Child = { id: string; nickname: string; username: string | null; grade: number };

/**
 * Velinin çocukları (RLS: veli yalnızca kendi çocuklarının kaydını ve profilini okur). Sorgu başarısız olursa
 * liste boş değil "yüklenemedi" olarak gösterilir; böylece veli olmayan bir çocuğu yeniden eklemeye kalkmaz.
 */
async function loadChildren(): Promise<Child[] | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('students')
      .select('profile_id, username, grade, profile:profiles!students_profile_id_fkey(display_name)')
      .order('username');
    if (error || !data) return null;
    return data.map((row) => {
      const profile = Array.isArray(row.profile) ? row.profile[0] : row.profile;
      return {
        id: String(row.profile_id),
        nickname: String(profile?.display_name ?? ''),
        username: row.username ? String(row.username) : null,
        grade: Number(row.grade),
      };
    });
  } catch {
    return null;
  }
}

/**
 * Çocukların plan ilerlemesi (RLS: veli yalnızca kendi çocuklarının satırlarını okur). Sayfada yalnızca yüzde
 * gösterilir. Sorgu başarısız olursa null: çocuk listesi yine görünür, ilerleme satırı gösterilmez.
 */
async function loadProgress(children: Child[] | null): Promise<Map<string, PlanProgress> | null> {
  if (!children || children.length === 0) return null;
  try {
    return await listChildrenProgress(
      await createSupabaseServerClient(),
      children.map((child) => child.id),
    );
  } catch {
    return null;
  }
}

/** "Plan ilerlemesi: %40"; plan henüz yoksa bunu söyler. Ünite adı ya da tarih gösterilmez. */
function progressLine(progress: PlanProgress): string {
  return progress.total === 0
    ? tr.guardianPanel.planNotStarted
    : tr.guardianPanel.planProgress(formatPercent(progress.fraction));
}

type PageProps = { searchParams: Promise<{ eklendi?: string | string[]; silindi?: string | string[] }> };

/** Veli paneli: karşılama, eklenen çocuklar, "Çocuk hesabı ekle" (docs/ekran-akislari.md V2) ve hesap silme. */
export default async function GuardianHomePage({ searchParams }: PageProps) {
  const user = await requireRole('veli');
  const [children, { eklendi, silindi }] = await Promise.all([loadChildren(), searchParams]);
  const progress = await loadProgress(children);

  return (
    <AppShell appRole="veli">
      <div className={styles.page}>
        <SectionHeader level={1} title={tr.auth.welcome(user.display_name)} />
        {eklendi === '1' ? <Banner tone="success">{tr.child.success}</Banner> : null}
        {silindi === '1' ? <Banner tone="success">{tr.accountDeletion.child.success}</Banner> : null}

        <section className={styles.section} aria-labelledby="cocuklarim">
          <SectionHeader id="cocuklarim" title={tr.guardianPanel.childrenTitle} />
          {children === null ? (
            <Banner tone="error">{tr.guardianPanel.loadError}</Banner>
          ) : children.length === 0 ? (
            <StateView icon="family_restroom" title={tr.guardianPanel.emptyTitle} message={tr.guardianPanel.emptyBody} />
          ) : (
            <ul className={styles.list}>
              {children.map((child) => {
                const childProgress = progress?.get(child.id);
                return (
                  <li key={child.id}>
                    <Card>
                      <CardContent
                        icon="backpack"
                        title={child.nickname}
                        description={tr.guardianPanel.childLine(child.grade, child.username)}
                      />
                      {childProgress ? <p className={styles.progress}>{progressLine(childProgress)}</p> : null}
                      <DeleteAccount child={{ id: child.id, nickname: child.nickname }} />
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
          <div>
            <ButtonLink href="/veli/cocuk-ekle" icon="family_restroom">
              {tr.child.title}
            </ButtonLink>
          </div>
        </section>

        <SignOutButton />
        <DeleteAccount />
      </div>
    </AppShell>
  );
}
