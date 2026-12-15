import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DownloadSection } from './DownloadSection';

describe('DownloadSection', () => {
  it('opens the page under its heading with the home page’s picker', () => {
    render(<DownloadSection />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Valence for every screen' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Download Valence' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DownloadSection.displayName).toBe('DownloadSection');
  });
});
