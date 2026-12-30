import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ClearLibraryPartsDialog } from './ClearLibraryPartsDialog';
import type { JobDefinition } from '@ValenceClient/admin/fetchAdmin';
import type { Library } from '@ValenceContracts/schemas/Library';

const CLEAR: JobDefinition = {
  kind: 'library.clearParts',
  label: verbatimMessage('Clear and refresh'),
  description: verbatimMessage('Erases the chosen parts of a library.'),
  needsLibrary: true,
  destructive: true,
  takesParts: true,
  group: 'reset',
  runsByHand: true,
  schedulable: false,
};

const MOVIES: Library = {
  id: 'lib-movies',
  name: 'Movies',
  kind: 'movies',
  path: '/media/movies',
  itemCount: 10,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask',
  coverShape: 'square',
};

const MUSIC: Library = { ...MOVIES, id: 'lib-music', name: 'Music', kind: 'music' };

const BOOKS: Library = { ...MOVIES, id: 'lib-books', name: 'Books', kind: 'books' };

/**
 * Opens the dialog over the given libraries.
 */
const open = (libraries: Library[], onClear = vi.fn(), onClose = vi.fn()) =>
  render(
    <ClearLibraryPartsDialog
      definition={CLEAR}
      libraries={libraries}
      onClose={onClose}
      onClear={onClear}
    />,
  );

describe('ClearLibraryPartsDialog', () => {
  it('shows nothing while no job is chosen', () => {
    render(
      <ClearLibraryPartsDialog
        definition={null}
        libraries={[MOVIES]}
        onClose={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('starts with every library ticked and no part, so nothing goes unchosen', () => {
    open([MOVIES]);

    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'DescriptionsOverviews, taglines, genres and ratings' }),
    ).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Clear 0 parts' })).toBeDisabled();
  });

  it('clears the parts chosen from the libraries chosen', async () => {
    const onClear = vi.fn();

    open([MOVIES], onClear);

    await userEvent.click(
      screen.getByRole('checkbox', {
        name: 'TrailersTrailers from the metadata provider, not local trailer files',
      }),
    );
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'LogosThe title logo artwork for each title' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Clear 2 parts' }));

    expect(onClear).toHaveBeenCalledWith(
      'library.clearParts',
      ['lib-movies'],
      ['trailers', 'logos'],
    );
  });

  it('offers only what the ticked libraries have', async () => {
    open([MOVIES, MUSIC]);

    expect(
      screen.getByRole('checkbox', {
        name: 'TrailersTrailers from the metadata provider, not local trailer files',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'LyricsLyrics from tags, lyric files and the web' }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Movies10 items' }));

    expect(screen.queryByRole('checkbox', { name: /Trailers/ })).not.toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'LyricsLyrics from tags, lyric files and the web' }),
    ).toBeInTheDocument();
  });

  it('stops clearing a part once no ticked library has it', async () => {
    const onClear = vi.fn();

    open([MOVIES, MUSIC], onClear);

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'CastCast of each film and episode, and their roles' }),
    );
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'LyricsLyrics from tags, lyric files and the web' }),
    );
    await userEvent.click(screen.getByRole('checkbox', { name: 'Movies10 items' }));
    await userEvent.click(screen.getByRole('button', { name: 'Clear 1 part' }));

    expect(onClear).toHaveBeenCalledWith('library.clearParts', ['lib-music'], ['lyrics']);
  });

  it('says there is nothing to clear in a library where nothing is fetched', () => {
    open([BOOKS]);

    expect(screen.getByText(/no downloaded or generated data to clear/)).toBeInTheDocument();
  });

  it('asks for a library before it offers any part', async () => {
    open([MOVIES]);

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByText('Choose a library to see what can be cleared.')).toBeInTheDocument();
  });

  it('warns when getting a part back means reading every file again', async () => {
    open([MOVIES]);

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'LogosThe title logo artwork for each title' }),
    );

    expect(screen.queryByRole('note')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'DescriptionsOverviews, taglines, genres and ratings' }),
    );

    expect(screen.getByRole('note')).toHaveTextContent(/rescanning every file/);
  });

  it('lets a part be ticked and cleared again', async () => {
    open([MOVIES]);

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'CastCast of each film and episode, and their roles' }),
    );
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'CastCast of each film and episode, and their roles' }),
    );

    expect(screen.getByRole('button', { name: 'Clear 0 parts' })).toBeDisabled();
  });

  it('warns that clearing cannot be undone', () => {
    open([MOVIES]);

    expect(screen.getByText(/can’t be undone/)).toBeInTheDocument();
  });

  it('lets the operator back out', async () => {
    const onClose = vi.fn();
    const onClear = vi.fn();

    open([MOVIES], onClear, onClose);

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalled();
    expect(onClear).not.toHaveBeenCalled();
  });

  it('forgets what was ticked when opened again', async () => {
    const { rerender } = open([MOVIES]);

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'CastCast of each film and episode, and their roles' }),
    );

    rerender(
      <ClearLibraryPartsDialog
        definition={null}
        libraries={[MOVIES]}
        onClose={vi.fn()}
        onClear={vi.fn()}
      />,
    );
    rerender(
      <ClearLibraryPartsDialog
        definition={CLEAR}
        libraries={[MOVIES]}
        onClose={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('checkbox', { name: 'CastCast of each film and episode, and their roles' }),
    ).not.toBeChecked();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ClearLibraryPartsDialog.displayName).toBe('ClearLibraryPartsDialog');
  });
});
