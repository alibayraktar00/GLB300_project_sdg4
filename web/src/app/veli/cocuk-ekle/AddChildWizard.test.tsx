import { render, screen } from '@testing-library/react';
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
