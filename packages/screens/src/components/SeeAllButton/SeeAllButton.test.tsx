import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { SeeAllButton } from './SeeAllButton';

const { opened } = vi.hoisted(() => ({ opened: vi.fn() }));

vi.mock('@ValenceScreens/music/useMusicNavigation', () => ({
  useMusicNavigation: () => ({ view: { kind: 'home' }, open: opened }),
}));

describe('SeeAllButton', () => {
  it('says what it shows all of, and opens the page that holds them', async () => {
    renderInAnAddress(<SeeAllButton what="Comedy" view={{ kind: 'podcasts', chart: '1303' }} />);

    await userEvent.click(screen.getByRole('button', { name: 'See all Comedy' }));

    expect(screen.getByText('See all')).toBeInTheDocument();
    expect(opened).toHaveBeenCalledWith({ kind: 'podcasts', chart: '1303' });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SeeAllButton.displayName).toBe('SeeAllButton');
  });
});
