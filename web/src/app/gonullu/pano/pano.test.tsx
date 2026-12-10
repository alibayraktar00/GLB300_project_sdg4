import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import VolunteerHomePage from './page';

vi.mock('@/server/session', () => ({
  requireRole: vi.fn(async () => ({ id: 'gon-1', role: 'gonullu', status: 'aktif', display_name: 'Mehmet Demir' })),
}));
vi.mock('@/components/SignOutButton', () => ({ SignOutButton: () => null }));

describe('Gönüllü panosu (/gonullu/pano)', () => {
  it('sorular sayfasına bağlantı verir', async () => {
    const page = VolunteerHomePage();
    render(await (page.type as (props: unknown) => Promise<React.ReactElement>)(page.props));
    expect(screen.getByRole('link', { name: 'Öğrencilerin sorularını gör' })).toHaveAttribute('href', '/gonullu/sorular');
  });
});
