import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageCard } from './PageCard';

describe('PageCard', () => {
  it('stands the heading above the page, which scrolls on its own beneath it', () => {
    render(
      <PageCard header={<h1>Shows</h1>}>
        <p>Cards</p>
      </PageCard>,
    );

    const heading = screen.getByRole('heading', { name: 'Shows' });
    const page = screen.getByText('Cards');

    expect(heading.closest('header')).not.toBeNull();
    expect(page.closest('[data-direction="vertical"]')).not.toBeNull();
    expect(heading.closest('[data-direction="vertical"]')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PageCard.displayName).toBe('PageCard');
  });
});
