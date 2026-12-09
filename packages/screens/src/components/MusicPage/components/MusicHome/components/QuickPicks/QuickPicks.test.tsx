import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { QuickPicks } from './QuickPicks';

describe('QuickPicks', () => {
  it('offers each pick with its picture, and opens the one chosen', async () => {
    const { container } = renderInAnAddress(
      <QuickPicks
        picks={[
          {
            key: 'liked',
            label: 'Liked Songs',
            to: { kind: 'liked' },
            artworkUrl: null,
            isLiked: true,
          },
          { key: 'list', label: 'Road Trip', to: { kind: 'playlist', id: 'p1' }, artworkUrl: null },
          {
            key: 'album',
            label: 'Origin',
            to: { kind: 'album', id: 'a1' },
            artworkUrl: 'https://example.test/a.jpg',
          },
        ]}
      />,
    );

    expect(
      container.querySelectorAll('img[src="https://example.test/a.jpg"]').length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('Playlist')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Road Trip/ }));

    expect(window.location.search).toContain('playlist');
  });

  it('stands the picks three to a column', () => {
    const { container } = renderInAnAddress(
      <QuickPicks
        picks={['A', 'B', 'C', 'D'].map((name) => ({
          key: name,
          label: name,
          to: { kind: 'album', id: name },
          artworkUrl: null,
        }))}
      />,
    );
    const columns = [...container.querySelectorAll('ul > li')];

    expect(columns.map((column) => column.querySelectorAll('button').length)).toEqual([3, 1]);
  });

  it('draws nothing with nothing to pick', () => {
    const { container } = renderInAnAddress(<QuickPicks picks={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(QuickPicks.displayName).toBe('QuickPicks');
  });
});
