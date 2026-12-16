import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppWindow } from './AppWindow';

describe('AppWindow', () => {
  it('draws the page it is given inside the real app', async () => {
    render(
      <AppWindow here="films">
        <p>The films page</p>
      </AppWindow>,
    );

    expect(await screen.findByText('The films page')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AppWindow.displayName).toBe('AppWindow');
  });
});
