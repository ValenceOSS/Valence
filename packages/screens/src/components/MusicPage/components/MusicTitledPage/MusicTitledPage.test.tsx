import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { MusicTitledPage } from './MusicTitledPage';

describe('MusicTitledPage', () => {
  it('draws what is open in the page', () => {
    renderInAnAddress(<MusicTitledPage>An album</MusicTitledPage>);

    expect(screen.getByText('An album')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicTitledPage.displayName).toBe('MusicTitledPage');
  });
});
