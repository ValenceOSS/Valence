import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { TitleScreen } from '@ValenceLabs/screens/media/TitleScreen';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';
import { HOME } from '@ValenceLabs/screens/testing/HOME';

describe('TitleScreen', () => {
  it('opens a title over the home screen, and another from what is like it', async () => {
    render(<TitleScreen {...HOME} film={FILMS[1]} like={[FILMS[2]]} cast={[]} />);
    const dialog = await screen.findByRole('dialog', { name: 'Arrival' });
    await userEvent.click(within(dialog).getByRole('link', { name: 'Parasite, 2019' }));
    expect(await screen.findByRole('dialog', { name: 'Parasite' })).toBeInTheDocument();
  });

  it('closes the title and opens it again from the home screen', async () => {
    render(<TitleScreen {...HOME} film={FILMS[1]} like={[]} cast={[]} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }));
    await userEvent.click(screen.getByRole('button', { name: 'More info' }));
    expect(await screen.findByRole('dialog', { name: 'Interstellar' })).toBeInTheDocument();
  });
});
