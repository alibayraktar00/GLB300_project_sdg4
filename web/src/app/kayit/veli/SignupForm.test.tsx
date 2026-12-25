import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

import { SignupForm } from './SignupForm';

vi.mock('./actions', () => ({ registerGuardian: vi.fn() }));

describe('Veli kaydı formu: onaylanan metinler', () => {
  it.each([
    [tr.signup.readNotice, tr.signup.noticeLink, '/gizlilik'],
    [tr.signup.readTerms, tr.signup.termsLink, '/kosullar'],
  ])('"%s" kutusunun altında metnin bağlantısı vardır ve yeni sekmede açılır', (label, link, href) => {
    render(<SignupForm />);
    expect(screen.getByRole('switch', { name: label })).toHaveAccessibleDescription(link);
    expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', href);
    expect(screen.getByRole('link', { name: link })).toHaveAttribute('target', '_blank');
  });
});
