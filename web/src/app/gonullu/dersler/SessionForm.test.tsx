import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

const addSession = vi.fn();
vi.mock('./actions', () => ({ addSession: (...args: unknown[]) => addSession(...args) }));

const { SessionForm } = await import('./SessionForm');

const text = tr.tutorSessions;
const STUDENTS = [{ id: '22222222-2222-2222-2222-222222222222', name: 'Elif' }];

describe('yeni ders formu', () => {
  beforeEach(() => addSession.mockReset());

  it('hatayı alanın altında gösterir, alana bağlar ve yazılanı korur', async () => {
    addSession.mockResolvedValue({
      fieldErrors: { link: text.errors.linkInvalid },
      values: { student: STUDENTS[0]?.id, date: '2026-12-28', time: '15:30', duration: '40', link: 'https://ornek.com' },
    });
    render(<SessionForm students={STUDENTS} minDate="2026-12-25" />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: text.submit }));
    });

    const link = await screen.findByRole('textbox', { name: text.link });
    expect(link).toHaveAttribute('aria-invalid', 'true');
    expect(link).toHaveAccessibleDescription(`${text.linkHelp} ${text.errors.linkInvalid}`);
    expect(link).toHaveValue('https://ornek.com');
    expect(screen.getByRole('combobox', { name: text.student })).toHaveValue(STUDENTS[0]?.id);
  });

  it('kaydedilince başarı bandı, RLS reddinde hata bandı gösterir', async () => {
    addSession.mockResolvedValue({ sent: true });
    render(<SessionForm students={STUDENTS} minDate="2026-12-25" />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: text.submit }));
    });
    expect(await screen.findByRole('status')).toHaveTextContent(text.sent);

    addSession.mockResolvedValue({ formError: text.errors.notAllowed });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: text.submit }));
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(text.errors.notAllowed);
  });
});
