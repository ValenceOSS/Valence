import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { LiveTvPage } from './LiveTvPage';

vi.mock('@ValenceClient/profiles/useIsWatchingKids', () => ({
  useIsWatchingKids: () => true,
}));

describe('LiveTvPage', () => {
  it('says calmly that live TV is not on a kids’ profile', async () => {
    renderInAnAddress(<LiveTvPage />);

    expect(await screen.findByText('This isn’t on a child profile.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LiveTvPage.displayName).toBe('LiveTvPage');
  });
});
