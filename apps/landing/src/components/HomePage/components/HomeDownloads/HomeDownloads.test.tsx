import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { HomeDownloads } from './HomeDownloads';

describe('HomeDownloads', () => {
  it('starts at the server, with the commands that start one', () => {
    render(<HomeDownloads />);

    expect(
      screen.getByRole('figure', { name: 'Commands that start a server' }),
    ).toBeInTheDocument();
  });

  it('offers the phone app from the App Store, and says how to get it on Android', async () => {
    const user = userEvent.setup();

    render(<HomeDownloads />);

    await user.click(screen.getByRole('button', { name: 'Mobile' }));

    expect(screen.getByText('Valence for iPhone and iPad')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download on the App Store' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Android' }));

    expect(screen.getByText('Android is not on Google Play yet.')).toBeInTheDocument();
  });

  it('offers the television app', async () => {
    const user = userEvent.setup();

    render(<HomeDownloads />);

    await user.click(screen.getByRole('button', { name: 'TV' }));

    expect(screen.getByText('Valence for Apple TV')).toBeInTheDocument();
  });

  it('heads a page when given a heading', () => {
    render(<HomeDownloads heading="Valence for every screen" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Valence for every screen' }),
    ).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomeDownloads.displayName).toBe('HomeDownloads');
  });
});
