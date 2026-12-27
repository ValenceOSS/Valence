import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { BookSection } from './BookSection';
import type { BookShelfProps } from '@ValenceScreens/components/BookShelf/BookShelf.types';
import type { ContinueListeningProps } from '@ValenceScreens/components/ContinueListening/ContinueListening.types';

const mayAdminister = vi.hoisted(() => vi.fn<() => boolean>(() => false));

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({ may: () => false, mayAdminister: mayAdminister() }),
}));

vi.mock('@ValenceScreens/components/BookShelf/BookShelf', () => ({
  BookShelf: ({ keeps, onAddLibrary }: BookShelfProps) =>
    onAddLibrary === undefined ? (
      <p>{`shelf of ${keeps ?? 'read'}`}</p>
    ) : (
      <button type="button" onClick={onAddLibrary}>
        Add a library
      </button>
    ),
}));

vi.mock('@ValenceScreens/components/ContinueReading/ContinueReading', () => ({
  ContinueReading: () => <p>reading</p>,
}));

vi.mock('@ValenceScreens/components/ContinueListening/ContinueListening', () => ({
  ContinueListening: ({ onOpen }: ContinueListeningProps) => (
    <button
      type="button"
      onClick={() => {
        onOpen(anAudiobook().book);
      }}
    >
      listening
    </button>
  ),
}));

describe('BookSection', () => {
  it('lays out the books to hear, with what is being heard and what to discover', async () => {
    renderInAShell(<BookSection keeps="heard" lanes="px-4" discover={<p>discover</p>} />);

    expect(screen.queryByRole('heading', { name: 'Audiobooks' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Audiobooks' })).toBeInTheDocument();
    expect(screen.getByText('discover')).toBeInTheDocument();
    expect(screen.getByText('shelf of heard')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'listening' }));

    expect(window.location.search).toContain(anAudiobook().book.id);
  });

  it('lays out the books to read', () => {
    renderInAShell(<BookSection keeps="read" />);

    expect(screen.getByRole('heading', { name: 'Books', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('reading')).toBeInTheDocument();
  });

  it('offers an administrator somewhere to add a library', async () => {
    mayAdminister.mockReturnValue(true);

    renderInAShell(<BookSection keeps="read" />);

    await userEvent.click(screen.getByRole('button', { name: 'Add a library' }));

    expect(window.location.pathname).toBe('/admin/libraries');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(BookSection.displayName).toBe('BookSection');
  });
});
