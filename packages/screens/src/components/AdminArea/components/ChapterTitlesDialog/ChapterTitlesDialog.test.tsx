import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import type { ChapterTitles } from '@ValenceContracts/schemas/ChapterTitles';
import { ChapterTitlesDialog } from './ChapterTitlesDialog';

const fetchChapterTitles = vi.hoisted(() => vi.fn());
const saveChapterTitles = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/admin/fetchChapterTitles', () => ({ fetchChapterTitles }));
vi.mock('@ValenceClient/admin/saveChapterTitles', () => ({ saveChapterTitles }));

const TITLES: ChapterTitles = {
  chapters: [
    { title: 'Dawn', startSeconds: 0, endSeconds: 60 },
    { title: null, startSeconds: 60, endSeconds: 120 },
  ],
  use: 'automatic',
  isEdited: false,
  foundBy: 'contents',
};

const OF = { kind: 'books' as const, id: 'book' };

const draw = () => {
  const onClose = vi.fn();

  render(<ChapterTitlesDialog of={OF} name="Harbour Lights" onClose={onClose} />, {
    wrapper: CacheScope,
  });

  return onClose;
};

beforeEach(() => {
  fetchChapterTitles.mockReset().mockResolvedValue(TITLES);
  saveChapterTitles.mockReset().mockResolvedValue(TITLES);
});

describe('ChapterTitlesDialog', () => {
  it('saves only what was typed, leaving the others as they are, and closes', async () => {
    const onClose = draw();

    await userEvent.type(await screen.findByLabelText('Title of chapter 2'), 'Dusk');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(saveChapterTitles).toHaveBeenCalledWith(OF, {
      use: 'automatic',
      titles: [null, 'Dusk'],
    });
  });

  it('says how titles were found, and changes which are used at once', async () => {
    draw();

    expect(
      await screen.findByText('Valence found titles in the contents of the ebook.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByText('From the files'));

    await waitFor(() => {
      expect(saveChapterTitles).toHaveBeenCalledWith(OF, { use: 'files', titles: null });
    });
  });

  it('offers to give up typed titles', async () => {
    fetchChapterTitles.mockResolvedValue({ ...TITLES, use: 'found', isEdited: true });
    draw();

    await userEvent.click(await screen.findByRole('button', { name: 'Remove the edits' }));

    await waitFor(() => {
      expect(saveChapterTitles).toHaveBeenCalledWith(OF, { use: 'found', titles: null });
    });
  });

  it('stays open with what was typed where saving fails', async () => {
    saveChapterTitles.mockRejectedValue(new Error('They changed.'));

    const onClose = draw();

    await userEvent.type(await screen.findByLabelText('Title of chapter 2'), 'Dusk');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
    });
    expect(screen.getByLabelText('Title of chapter 2')).toHaveValue('Dusk');
    expect(onClose).not.toHaveBeenCalled();
  });
});
