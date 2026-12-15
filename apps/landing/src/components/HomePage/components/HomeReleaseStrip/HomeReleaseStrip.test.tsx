import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomeReleaseStrip } from '@ValenceLanding/components/HomePage/components/HomeReleaseStrip/HomeReleaseStrip';
import { CHANGELOG } from '@ValenceLanding/content/changelog/CHANGELOG';
import { renderWithRoutes } from '@ValenceLanding/testing/renderWithRoutes';

describe('HomeReleaseStrip', () => {
  it('names the newest release and leads to its changelog page', async () => {
    const newest = CHANGELOG[0];
    await renderWithRoutes(HomeReleaseStrip, '/');

    expect(newest).toBeDefined();
    expect(screen.getByText(newest?.version ?? '')).toBeInTheDocument();
    expect(screen.getByText(newest?.title ?? '')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', `/changelog/${newest?.slug ?? ''}`);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomeReleaseStrip.displayName).toBe('HomeReleaseStrip');
  });
});
