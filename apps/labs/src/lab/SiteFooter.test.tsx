import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SiteFooter } from './SiteFooter';

describe('SiteFooter', () => {
  it('links out to the rest of Valence', () => {
    render(<SiteFooter />);
    expect(screen.getAllByRole('navigation').length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('link').some((link) => link.getAttribute('href')?.includes('github.com')),
    ).toBe(true);
  });
});
