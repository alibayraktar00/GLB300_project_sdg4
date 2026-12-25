import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { Topic } from '@/server/topics';
import { tr } from '@/strings/tr';

import { DailyGoalSection } from './DailyGoalSection';

const text = tr.dailyGoal;
const topic: Topic = {
  id: 2,
  title: 'Üslü İfadeler',
  sort_order: 2,
  eba_url: 'https://eba.gov.tr/unite',
  eba_start_title: 'Giriş videosu',
  eba_start_url: 'https://eba.gov.tr/baslangic',
};
const unitGoal = { kind: 'unit', topic } as const;

const good = () => screen.getByTestId('hedef-iyi');
const tired = () => screen.getByTestId('hedef-yorgun');

describe('DailyGoalSection', () => {
  it('soruyu iki seçenekle sorar; hiçbiri önceden seçili değildir', () => {
    render(<DailyGoalSection goal={unitGoal} />);
    const group = screen.getByRole('group', { name: 'Bugün nasıl hissediyorsun?' });
    const radios = within(group).getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(within(group).getByRole('radio', { name: 'İyiyim' })).not.toBeChecked();
    expect(within(group).getByRole('radio', { name: 'Bugün yorgunum' })).not.toBeChecked();
    expect(screen.getByText('Sıradaki ünite: Üslü İfadeler')).toBeInTheDocument();
  });

  it('"İyiyim": 3 adım; ünitenin EBA bağlantısı ve Sorular bağlantısı', () => {
    render(<DailyGoalSection goal={unitGoal} />);
    const steps = within(good()).getAllByRole('listitem');
    expect(steps).toHaveLength(3);
    const eba = within(steps[0] as HTMLElement).getByRole('link');
    expect(eba).toHaveAttribute('href', 'https://eba.gov.tr/unite');
    expect(eba).toHaveAttribute('target', '_blank');
    expect(eba).toHaveAccessibleName(expect.stringContaining('(Üslü İfadeler, yeni sekmede açılır)'));
    expect(within(steps[2] as HTMLElement).getByRole('link')).toHaveAttribute('href', '/ogrenci/sorular');
  });

  it('"Bugün yorgunum": tek 5 dakikalık adım, EBA bağlantısı ve "bu kadarı yeter" cümlesi', () => {
    render(<DailyGoalSection goal={unitGoal} />);
    expect(within(tired()).queryByRole('list')).not.toBeInTheDocument();
    expect(within(tired()).getByText(text.tired.review)).toHaveTextContent('5 dakika');
    expect(within(tired()).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([topic.eba_url]);
    expect(within(tired()).getByText(text.tired.enough)).toBeInTheDocument();
  });

  it('ünite sayfası yoksa başlangıç içeriğine gider; ikisi de yoksa bağlantı göstermez', () => {
    const { rerender } = render(<DailyGoalSection goal={{ kind: 'unit', topic: { ...topic, eba_url: null } }} />);
    expect(within(tired()).getByRole('link')).toHaveAttribute('href', 'https://eba.gov.tr/baslangic');
    rerender(<DailyGoalSection goal={{ kind: 'unit', topic: { ...topic, eba_url: null, eba_start_url: null } }} />);
    expect(within(tired()).queryByRole('link')).not.toBeInTheDocument();
  });

  it('cevap tarayıcıdan çıkmaz: form, gönder düğmesi ve istemci kodu yoktur', () => {
    // Sunucu HTML'i iki hedefi de içerir: JavaScript olmadan yalnızca CSS ile seçilir.
    const html = renderToStaticMarkup(<DailyGoalSection goal={unitGoal} />);
    expect(html).not.toMatch(/<form|<button|type="submit"/);
    expect(html).toContain(text.good.title);
    expect(html).toContain(text.tired.title);
    expect(html.match(/autoComplete="off"/gi)).toHaveLength(2);

    const source = readFileSync(join(process.cwd(), 'src/features/daily-goal/DailyGoalSection.tsx'), 'utf8');
    expect(source).not.toMatch(/['"]use (client|server)['"]/);
  });

  it('CSS seçimi radyo değerleriyle aynı adları kullanır', () => {
    render(<DailyGoalSection goal={unitGoal} />);
    const css = readFileSync(join(process.cwd(), 'src/features/daily-goal/DailyGoalSection.module.css'), 'utf8');
    for (const radio of screen.getAllByRole('radio')) {
      expect(css).toContain(`input[value='${radio.getAttribute('value')}']:checked`);
    }
  });

  it('plan yoksa plana gönderir; bütün üniteler bittiyse kutlar; yüklenemezse hata gösterir', () => {
    const { rerender } = render(<DailyGoalSection goal={{ kind: 'no-plan' }} />);
    expect(screen.getByRole('link', { name: text.noPlanLink })).toHaveAttribute('href', '/ogrenci/plan');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();

    rerender(<DailyGoalSection goal={{ kind: 'finished' }} />);
    expect(screen.getByText(text.finished)).toHaveTextContent('Tebrikler');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();

    rerender(<DailyGoalSection goal={null} />);
    expect(screen.getByRole('alert')).toHaveTextContent(text.loadError);
  });
});
