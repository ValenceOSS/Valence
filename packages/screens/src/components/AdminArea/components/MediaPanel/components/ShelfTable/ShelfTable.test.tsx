import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ShelfTable } from './ShelfTable';
import type { ShelfItem } from '@ValenceScreens/components/AdminArea/components/MediaPanel/ShelfItem.types';

const album = (overrides: Partial<ShelfItem> = {}): ShelfItem => ({
  id: 'album-1',
  name: 'Blue',
  year: 1971,
  detail: 'Joni Mitchell · 10 tracks',
  cover: '/api/music/albums/album-1/artwork',
  isSquare: true,
  sizeBytes: 300_000_000,
  addedAt: '2026-09-21T00:00:00.000Z',
  onCorrect: null,
  place: null,
  ...overrides,
});

describe('ShelfTable', () => {
  it('lists each thing with its cover, year and a line about it', () => {
    render(<ShelfTable label="Music" items={[album()]} toolbar={null} emptyMessage="None." />);

    expect(screen.getByText('Blue')).toBeInTheDocument();
    expect(screen.getByText('1971')).toBeInTheDocument();
    expect(screen.getByText('Joni Mitchell · 10 tracks')).toBeInTheDocument();
  });

  it('corrects a match from its menu, and offers no menu where nothing can be corrected', async () => {
    const onCorrect = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(
      <ShelfTable label="Music" items={[album()]} toolbar={null} emptyMessage="None." />,
    );

    expect(screen.queryByRole('button', { name: 'Actions for Blue' })).not.toBeInTheDocument();

    rerender(
      <ShelfTable
        label="Music"
        items={[album({ onCorrect })]}
        toolbar={null}
        emptyMessage="None."
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Actions for Blue' }));
    await user.click(await screen.findByRole('menuitem', { name: /Wrong match/ }));

    expect(onCorrect).toHaveBeenCalled();
  });

  it('opens the chapter titles of an audiobook from its menu', async () => {
    const onEditChapters = vi.fn();
    const user = userEvent.setup();

    render(
      <ShelfTable
        label="Books"
        items={[album({ onEditChapters })]}
        toolbar={null}
        emptyMessage="None."
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Actions for Blue' }));
    await user.click(await screen.findByRole('menuitem', { name: /Edit chapters/ }));

    expect(onEditChapters).toHaveBeenCalled();
  });

  it('shows where each thing is, and opens its folder in Media’s folders', async () => {
    const onOpenFolder = vi.fn();
    const user = userEvent.setup();

    render(
      <ShelfTable
        label="Music"
        items={[
          album({
            place: { shown: 'Joni Mitchell/Blue', folder: '/media/music/Joni Mitchell/Blue' },
          }),
        ]}
        toolbar={null}
        emptyMessage="None."
        onOpenFolder={onOpenFolder}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Show /media/music/Joni Mitchell/Blue in Folders' }),
    );

    expect(onOpenFolder).toHaveBeenCalledWith('/media/music/Joni Mitchell/Blue');
  });

  it('marks whether each audiobook is matched, needs a look or is unmatched', () => {
    render(
      <ShelfTable
        label="Books"
        items={[
          album({ id: 'a', name: 'One', match: 'matched' }),
          album({ id: 'b', name: 'Two', match: 'review' }),
          album({ id: 'c', name: 'Three', match: 'unmatched' }),
          album({ id: 'd', name: 'Four' }),
        ]}
        toolbar={null}
        emptyMessage="None."
      />,
    );

    expect(screen.getByText('Matched')).toBeInTheDocument();
    expect(screen.getByText('Needs a look')).toBeInTheDocument();
    expect(screen.getByText('Unmatched')).toBeInTheDocument();
  });

  it('says so when there is nothing on the shelf', () => {
    render(<ShelfTable label="Music" items={[]} toolbar={null} emptyMessage="Nothing yet." />);

    expect(screen.getByText('Nothing yet.')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ShelfTable.displayName).toBe('ShelfTable');
  });

  it('marks something a scan could not read, saying why, with a way to its folder', async () => {
    const onOpenFolder = vi.fn();
    const user = userEvent.setup();

    render(
      <ShelfTable
        label="Audiobooks"
        items={[
          album({
            id: 'unreadable:/books/Locked',
            name: 'Locked',
            year: null,
            detail: 'Not in the library. Valence isn’t allowed to open this folder.',
            cover: null,
            place: { shown: 'Locked', folder: '/books/Locked' },
            unreadable: {
              path: '/books/Locked',
              libraryId: 'books',
              libraryName: 'Audiobooks',
              reason: { code: null, message: 'No.', values: {} },
              atMs: 1,
              isFolder: true,
              sizeBytes: null,
            },
          }),
        ]}
        toolbar={null}
        emptyMessage="None."
        onOpenFolder={onOpenFolder}
      />,
    );

    expect(screen.getByText('Couldn’t be read')).toBeInTheDocument();
    expect(
      screen.getByText('Not in the library. Valence isn’t allowed to open this folder.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Failed /u)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /\/books\/Locked/ }));

    expect(onOpenFolder).toHaveBeenCalledWith('/books/Locked');
  });

  it('opens a folder of files that could not be read to show each, and reads them again', async () => {
    const onReadAgain = vi.fn();
    const user = userEvent.setup();
    const file = (name: string, why: string): ShelfItem =>
      album({
        id: `unreadable:${name}`,
        name,
        detail: why,
        cover: null,
        readAgain: [`/a/${name}`],
      });

    render(
      <ShelfTable
        label="Music"
        items={[
          album({
            id: 'unreadable-folder:/a',
            name: 'Broken Album',
            detail: 'Files that couldn’t be read: 2',
            cover: null,
            readAgain: ['/a/01.flac', '/a/02.m4a'],
            children: [file('01.flac', 'Looks damaged.'), file('02.m4a', 'No sound in it.')],
          }),
        ]}
        toolbar={null}
        emptyMessage="None."
        onReadAgain={onReadAgain}
      />,
    );

    expect(screen.queryByText('01.flac')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show the files in Broken Album' }));

    expect(screen.getByText('01.flac')).toBeInTheDocument();
    expect(screen.getByText('No sound in it.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Actions for Broken Album' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Read again' }));

    expect(onReadAgain).toHaveBeenCalledWith(['/a/01.flac', '/a/02.m4a']);
  });

  it('opens an album to its numbered tracks, saying so first', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();

    render(
      <ShelfTable
        label="Music"
        items={[
          album({
            childrenAre: 'tracks',
            children: [
              album({
                id: 'track-1',
                name: 'All I Want',
                number: '1',
                detail: '3:32 · FLAC',
                cover: null,
              }),
            ],
          }),
        ]}
        toolbar={null}
        emptyMessage="None."
        onOpen={onOpen}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Show the tracks of Blue' }));

    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'album-1' }));
    expect(screen.getByText('All I Want')).toBeInTheDocument();
    expect(screen.getByText('3:32 · FLAC')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hide the tracks of Blue' })).toBeInTheDocument();
  });
});
