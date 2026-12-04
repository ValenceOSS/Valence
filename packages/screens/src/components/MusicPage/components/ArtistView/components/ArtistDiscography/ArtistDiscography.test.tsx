import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { ArtistDiscography } from './ArtistDiscography';
import type { DiscographyRelease } from '@ValenceContracts/schemas/ArtistDiscography';

vi.mock('@ValenceClient/requests/useMayRequestMusic', () => ({ useMayRequestMusic: () => true }));

const aRelease = (
  id: string,
  title: string,
  more: Partial<DiscographyRelease> = {},
): DiscographyRelease => ({
  id: `0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f${id}`,
  title,
  type: 'album',
  year: 2020,
  coverUrl: null,
  albumId: null,
  ...more,
});

const RELEASES = [
  aRelease('01', 'Owned Album', { albumId: 'album-1' }),
  aRelease('02', 'Missing Album', { year: null }),
  aRelease('03', 'An EP', { type: 'ep' }),
];

describe('ArtistDiscography', () => {
  it('shows the albums at first, marking those in the library', () => {
    renderInAnAddress(<ArtistDiscography releases={RELEASES} onLibraryOnly={vi.fn()} />);

    expect(screen.getByRole('region', { name: /Full discography/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Owned Album/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Missing Album/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^An EP/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Owned Album/ })).toHaveTextContent(
      'In your library',
    );
  });

  it('opens an album in the library, and asks for one that is not', async () => {
    renderInAnAddress(<ArtistDiscography releases={RELEASES} onLibraryOnly={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: /^Missing Album/ }));

    expect(window.location.search).toContain('ask=');

    window.history.replaceState(null, '', '/');

    await userEvent.click(screen.getByRole('button', { name: 'Request Missing Album' }));

    expect(window.location.search).toContain('ask=');

    await userEvent.click(screen.getByRole('button', { name: /Owned Album/ }));

    expect(window.location.search).toContain('album-1');
  });

  it('shows every release where there are no albums, and goes back to the library alone', async () => {
    const onLibraryOnly = vi.fn();

    renderInAnAddress(
      <ArtistDiscography
        releases={[aRelease('03', 'An EP', { type: 'ep' })]}
        onLibraryOnly={onLibraryOnly}
      />,
    );

    expect(screen.getByRole('button', { name: /^An EP/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Library only' }));

    expect(onLibraryOnly).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ArtistDiscography.displayName).toBe('ArtistDiscography');
  });
});
