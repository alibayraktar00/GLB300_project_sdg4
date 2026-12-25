import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

import { AddChildWizard } from './AddChildWizard';

vi.mock('./actions', () => ({ addChild: vi.fn() }));

describe('Çocuk hesabı ekleme formu: yardım metinleri', () => {
  it('kullanıcı adı ve şifre alanları kendi yardım metniyle açıklanır', () => {
    render(<AddChildWizard />);
    expect(screen.getByLabelText(tr.child.username)).toHaveAccessibleDescription(tr.child.usernameHelp);
    expect(screen.getByLabelText(tr.child.password)).toHaveAccessibleDescription(tr.child.passwordHelp);
    expect(tr.child.usernameHelp).toContain('"elif8" veya "mavikus"');
    expect(tr.child.passwordHelp).toContain('Şifreyi çocuğuna sen vereceksin.');
  });

  it('çocuğun nasıl giriş yapacağı formda anlatılır', () => {
    render(<AddChildWizard />);
    expect(screen.getByText(tr.child.loginHelpTitle)).toBeInTheDocument();
    expect(screen.getByText(tr.child.loginHelpText)).toBeInTheDocument();
  });
});

describe('Çocuk hesabı ekleme formu: açık rıza metni', () => {
  it('rızayı hesabı silerek sona erdirmeyi ve gönüllünün gördüklerini anlatır; olmayan bir özellikten söz etmez', () => {
    render(<AddChildWizard />);
    fireEvent.change(screen.getByLabelText(tr.child.nickname), { target: { value: 'Mavi Kuş' } });
    fireEvent.change(screen.getByLabelText(tr.child.username), { target: { value: 'mavikus' } });
    fireEvent.change(screen.getByLabelText(tr.child.password), { target: { value: 'sifre12345' } });
    fireEvent.click(screen.getByRole('button', { name: tr.child.next }));

    expect(screen.getByRole('heading', { name: tr.legal.ar1Title })).toBeInTheDocument();
    const text = screen.getAllByRole('listitem').map((item) => item.textContent).join(' ');
    expect(text).toContain(tr.accountDeletion.child.title);
    expect(text).toContain('hemen silinir');
    expect(text).toContain('Veritabanı yedekleri');
    // RLS: gönüllü `students` tablosunu okuyamaz (supabase/tests/database/01_profil_okuma.sql).
    expect(text).toContain('Gönüllü çocuğunun kullanıcı adını, kayıtlı sınıfını, velisini ve telafi planını göremez.');
    expect(text).not.toMatch(/Ayarlar|30 gün|tarih aralığı/);
  });
});
