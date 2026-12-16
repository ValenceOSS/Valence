import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DesktopShot } from './DesktopShot';

describe('DesktopShot', () => {
  it('shows the picture of the home page when given no page', () => {
    render(<DesktopShot isShown />);

    expect(
      screen.getByAltText('The Valence app on a Mac, open on its home page'),
    ).toBeInTheDocument();
  });

  it('draws a page passed in inside the real app instead', async () => {
    render(
      <DesktopShot isShown here="music">
        <p>The music page</p>
      </DesktopShot>,
    );

    expect(await screen.findByText('The music page')).toBeInTheDocument();
    expect(screen.queryByAltText('The Valence app on a Mac, open on its home page')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DesktopShot.displayName).toBe('DesktopShot');
  });
});
