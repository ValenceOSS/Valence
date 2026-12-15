import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithRoutes } from '@ValenceLanding/testing/renderWithRoutes';
import { HomePage } from './HomePage';

/**
 * Whether one element comes after another in the document.
 *
 * @returns True when `later` follows `earlier`.
 */
const follows = (earlier: Element, later: Element): boolean =>
  (earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe('HomePage', () => {
  it('opens with the hero, on its tide of light', async () => {
    const { container } = await renderWithRoutes(HomePage);

    expect(container.querySelector('[aria-hidden]')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Stream everything you own.' }),
    ).toBeInTheDocument();
  });

  it('shows the app itself within the hero', async () => {
    await renderWithRoutes(HomePage);

    expect(
      screen.getByAltText('The Valence app on a Mac, open on its home page'),
    ).toBeInTheDocument();
  });

  it('runs from what it is built with, to what it does, to downloading it, to how it compares, to getting started', async () => {
    await renderWithRoutes(HomePage);

    const order = [
      screen.getByRole('region', { name: 'Built with' }),
      screen.getByRole('region', { name: 'Everything you own, in one place' }),
      screen.getByRole('region', { name: 'Download Valence' }),
      screen.getByRole('region', { name: 'How Valence compares' }),
      screen.getByRole('region', { name: 'Ready to get started?' }),
    ];

    order.slice(1).forEach((section, at) => {
      const before = order[at];

      expect(before !== undefined && follows(before, section)).toBe(true);
    });
  });

  it('leaves linked servers to their own page', async () => {
    await renderWithRoutes(HomePage);

    expect(screen.queryByRole('region', { name: 'Linked servers' })).not.toBeInTheDocument();
  });

  it('ends asking whether you are ready, leaving releases to the changelog', async () => {
    await renderWithRoutes(HomePage);

    expect(screen.queryByRole('region', { name: 'Changelog' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Ready to get started?' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomePage.displayName).toBe('HomePage');
  });
});
