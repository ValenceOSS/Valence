import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithRoutes } from '@ValenceLanding/testing/renderWithRoutes';
import { DownloadSection } from './DownloadSection';

describe('DownloadSection', () => {
  it('opens the page under its heading with the home page’s picker', async () => {
    await renderWithRoutes(DownloadSection, '/downloads');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Valence for every screen' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Download Valence' })).toBeInTheDocument();
  });

  it('opens on the platform the address asks for', async () => {
    await renderWithRoutes(DownloadSection, '/downloads?for=android');

    expect(screen.getByText('Valence for Android')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DownloadSection.displayName).toBe('DownloadSection');
  });
});
