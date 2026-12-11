import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MenuPages } from './MenuPages';

describe('MenuPages', () => {
  it('shows the page it is on, and lets the one it leaves go out of reach', async () => {
    const { rerender } = render(
      <MenuPages page="groups" direction={-1}>
        <p>Genre</p>
      </MenuPages>,
    );

    expect(screen.getByText('Genre')).toBeInTheDocument();

    rerender(
      <MenuPages page="genre" direction={1}>
        <p>Rock</p>
      </MenuPages>,
    );

    expect(screen.getByText('Rock').closest('[data-menu-page]')).not.toHaveAttribute('inert');
    await waitFor(() => {
      expect(screen.queryByText('Genre')).not.toBeInTheDocument();
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MenuPages.displayName).toBe('MenuPages');
  });
});
