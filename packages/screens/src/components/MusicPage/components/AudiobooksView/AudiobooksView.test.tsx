import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { AudiobooksView } from './AudiobooksView';
import type { BookSectionProps } from '@ValenceScreens/components/BookSection/BookSection.types';
import type { AudiobookDiscoverRowsProps } from '@ValenceScreens/components/AudiobookDiscoverRows/AudiobookDiscoverRows.types';

vi.mock('@ValenceScreens/components/BookSection/BookSection', () => ({
  BookSection: ({ keeps, discover }: BookSectionProps) => (
    <section aria-label={keeps}>{discover}</section>
  ),
}));

vi.mock('@ValenceScreens/components/AudiobookDiscoverRows/AudiobookDiscoverRows', () => ({
  AudiobookDiscoverRows: ({ onOpen }: AudiobookDiscoverRowsProps) => (
    <button
      type="button"
      onClick={() => {
        onOpen('b1');
      }}
    >
      A discovered book
    </button>
  ),
}));

describe('AudiobooksView', () => {
  it('lays out the books to hear with what there is to discover, and opens a book', async () => {
    renderInAnAddress(<AudiobooksView />);

    expect(screen.getByRole('region', { name: 'heard' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'A discovered book' }));

    expect(window.location.search).toContain('b1');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AudiobooksView.displayName).toBe('AudiobooksView');
  });
});
