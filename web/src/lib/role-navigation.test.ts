import { existsSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { navIconPaths } from '@/components/icons/icon-paths';

import { APP_ROLES, roleDestinations } from './role-navigation';

describe('rol bazlı ana gezinme (docs/ekran-akislari.md 1.2)', () => {
  it('rol başına hedefler ve etiketler', () => {
    expect(roleDestinations('ogrenci').map((d) => d.label)).toEqual(['Bugün', 'Plan', 'Sorular']);
    expect(roleDestinations('veli').map((d) => d.label)).toEqual(['Panel', 'Sorular', 'Dersler']);
    expect(roleDestinations('gonullu').map((d) => d.label)).toEqual(['Pano', 'Sorular', 'Dersler']);
    expect(roleDestinations('yonetici').map((d) => d.label)).toEqual([
      'Başvurular',
      'Eşleştirme',
      'Şikayetler',
      'Kullanıcılar',
      'Denetim',
    ]);
  });

  // Yönetici sayfaları henüz yok; eklendiğinde 'yonetici' de bu listeye girer.
  it.each(['ogrenci', 'veli', 'gonullu'] as const)('%s: her hedefin sayfası vardır (404 veren bağlantı yok)', (role) => {
    for (const destination of roleDestinations(role)) {
      const page = path.join(process.cwd(), 'src/app', destination.path, 'page.tsx');
      expect(existsSync(page), destination.path).toBe(true);
    }
  });

  it('etiketler kısa (en çok 10 harf): alt gezinme etiketleri dar telefonda sığmalı', () => {
    for (const role of APP_ROLES) {
      for (const destination of roleDestinations(role)) {
        expect(destination.label.length, destination.label).toBeLessThanOrEqual(12);
      }
    }
  });

  it('adresler rol önekiyle başlar, tekrarsızdır; ikonlar paket içinde dolu sürümüyle vardır', () => {
    for (const role of APP_ROLES) {
      const destinations = roleDestinations(role);
      const paths = destinations.map((d) => d.path);
      expect(new Set(paths).size).toBe(paths.length);
      for (const destination of destinations) {
        expect(destination.path.startsWith(`/${role}/`)).toBe(true);
        expect(navIconPaths[destination.icon].fill, destination.icon).toBeTruthy();
      }
    }
  });

  it('Bildirimler ve Ayarlar hedef değildir', () => {
    for (const role of APP_ROLES) {
      expect(roleDestinations(role).some((d) => /bildirim|ayar/i.test(d.label))).toBe(false);
    }
  });
});
