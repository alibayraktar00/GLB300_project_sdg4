import type { NavIconName } from '@/components/Icon';
import { tr } from '@/strings/tr';

/** Kullanıcı rolleri (`profiles.role`, docs/plan.md 5.1). Adres önekleri bu adlarla aynıdır. */
export type AppRole = 'ogrenci' | 'veli' | 'gonullu' | 'yonetici';

export const APP_ROLES: readonly AppRole[] = ['ogrenci', 'veli', 'gonullu', 'yonetici'];

export type RoleDestination = {
  /** Rol önekiyle başlayan kök adres, ör. `/ogrenci/bugun`. */
  path: string;
  label: string;
  icon: NavIconName;
};

/**
 * Rol bazlı ana gezinme (docs/ekran-akislari.md 1.2). Telefonda alt çubuk, geniş ekranda yan menü olur.
 *
 * - Yalnızca sayfası olan hedefler yazılır (role-navigation.test.ts denetler); yeni sayfa eklenince hedefi de eklenir.
 * - Öğrenci 3 hedef: az seçenek sakin arayüz demektir. Yaklaşan dersler Bugün sayfasındadır.
 * - Yönetici sayfaları henüz yok; bu menü şimdilik yalnızca galeride görünür.
 */
export function roleDestinations(role: AppRole): RoleDestination[] {
  switch (role) {
    case 'ogrenci':
      return [
        { path: '/ogrenci/bugun', label: tr.nav.today, icon: 'wb_sunny' },
        { path: '/ogrenci/plan', label: tr.nav.plan, icon: 'event_note' },
        { path: '/ogrenci/sorular', label: tr.nav.questions, icon: 'forum' },
      ];
    case 'veli':
      return [
        { path: '/veli/panel', label: tr.nav.guardianHome, icon: 'dashboard' },
        { path: '/veli/sorular', label: tr.nav.questions, icon: 'forum' },
        { path: '/veli/dersler', label: tr.nav.lessons, icon: 'videocam' },
      ];
    case 'gonullu':
      return [
        { path: '/gonullu/pano', label: tr.nav.volunteerHome, icon: 'dashboard' },
        { path: '/gonullu/sorular', label: tr.nav.questions, icon: 'forum' },
        { path: '/gonullu/dersler', label: tr.nav.lessons, icon: 'videocam' },
      ];
    case 'yonetici':
      return [
        { path: '/yonetici/basvurular', label: tr.nav.applications, icon: 'assignment_ind' },
        { path: '/yonetici/eslestirme', label: tr.nav.matching, icon: 'handshake' },
        { path: '/yonetici/sikayetler', label: tr.nav.reports, icon: 'shield' },
        { path: '/yonetici/kullanicilar', label: tr.nav.users, icon: 'group' },
        { path: '/yonetici/denetim', label: tr.nav.audit, icon: 'fact_check' },
      ];
  }
}

export const ROLE_LABELS: Record<AppRole, string> = {
  ogrenci: tr.roles.student,
  veli: tr.roles.guardian,
  gonullu: tr.roles.volunteer,
  yonetici: tr.roles.admin,
};
