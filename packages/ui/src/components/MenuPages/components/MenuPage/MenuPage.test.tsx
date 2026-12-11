import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MenuPage } from './MenuPage';

describe('MenuPage', () => {
  it('holds what it is given, within reach while it is showing', () => {
    render(
      <MenuPage direction={1}>
        <p>Quality</p>
      </MenuPage>,
    );

    expect(screen.getByText('Quality').closest('[data-menu-page]')).not.toHaveAttribute('inert');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MenuPage.displayName).toBe('MenuPage');
  });
});
