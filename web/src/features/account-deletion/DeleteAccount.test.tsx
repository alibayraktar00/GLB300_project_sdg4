import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

const deleteChildAccount = vi.fn();
const deleteParentAccount = vi.fn();
vi.mock('./actions', () => ({
  deleteChildAccount: (...args: unknown[]) => deleteChildAccount(...args),
  deleteParentAccount: (...args: unknown[]) => deleteParentAccount(...args),
}));

const { DeleteAccount } = await import('./DeleteAccount');

const text = tr.accountDeletion;
const child = { id: 'c1', nickname: 'Elif' };
const details = () => document.querySelector('details') as HTMLDetailsElement;

beforeEach(() => vi.clearAllMocks());

describe('hesap silme bölümü', () => {
  it('kapalı başlar; çocuk için silinecekleri ve geri alınamayacağını yazar', () => {
    render(<DeleteAccount child={child} />);
    expect(details().open).toBe(false);
    expect(document.querySelector('summary')).toHaveTextContent('Çocuğun hesabını sil (Elif)');

    details().open = true;
    const list = screen.getByRole('list', { name: text.child.lead('Elif') });
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual([...text.child.items]);
    expect(screen.getByText(text.irreversible)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: text.confirmLabel })).toBeRequired();
  });

  it('veli için kendi listesini gösterir', () => {
    render(<DeleteAccount />);
    details().open = true;
    expect(document.querySelector('summary')).toHaveTextContent(text.parent.title);
    const list = screen.getByRole('list', { name: text.parent.lead });
    expect(within(list).getAllByRole('listitem')).toHaveLength(text.parent.items.length);
    expect(document.querySelector('input[name="child"]')).toBeNull();
  });

  it('çocuğun kimliğini gönderir; onay hatası alana bağlanır ve bölüm açık kalır', async () => {
    deleteChildAccount.mockResolvedValue({ confirmError: text.errors.confirm });
    render(<DeleteAccount child={child} />);
    details().open = true;
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: text.child.submit }));
    });
    expect((deleteChildAccount.mock.calls[0]?.[1] as FormData).get('child')).toBe('c1');
    expect(deleteParentAccount).not.toHaveBeenCalled();
    const input = await screen.findByRole('textbox', { name: text.confirmLabel });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(text.errors.confirm);
    expect(details().open).toBe(true);
  });

  it('fotoğraflar silinemezse hatayı duyurur', async () => {
    deleteParentAccount.mockResolvedValue({ formError: text.errors.photos });
    render(<DeleteAccount />);
    details().open = true;
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: text.parent.submit }));
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(text.errors.photos);
  });
});
