import { act, render, userEvent } from '@testing-library/react-native';
import { startAtChapter } from '@ValenceClient/books/startAtChapter';
import { tracksOf } from '@ValenceClient/books/tracksOf';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { aFakeAudiobookPlayer } from '@ValenceMobile/testing/aFakeAudiobookPlayer';
import type { ListeningProgress } from '@ValenceContracts/schemas/Book';
import { say } from '@ValenceI18n/say';
import { TheChaptersToHear } from './TheChaptersToHear';

jest.mock('@ValenceClient/books/startAtChapter', () => ({ startAtChapter: jest.fn() }));

let mockFake = aFakeAudiobookPlayer();

jest.mock('@ValenceMobile/books/thePhonesAudiobookPlayer', () => ({
  thePhonesAudiobookPlayer: () => mockFake.player,
}));

const { book, chapters } = anAudiobook();

const tracks = tracksOf(chapters);

const SECOND_TRACK = tracks[1]?.id ?? '';

/**
 * Where somebody last stopped in the book.
 *
 * @param chapterId - The track they stopped in.
 * @param positionSeconds - How far into it.
 * @param isFinished - Whether they had heard it all.
 * @returns The place.
 */
const stoppedIn = (
  chapterId: string,
  positionSeconds: number,
  isFinished = false,
): ListeningProgress => ({
  bookId: book.id,
  chapterId,
  positionSeconds,
  isFinished,
  updatedAt: '2026-09-23T00:00:00.000Z',
});

/**
 * Draws the chapters of the book, stopped where it is given.
 *
 * @param saved - Where the listener last stopped, if anywhere.
 * @param onListen - Told the book was started.
 * @returns What was drawn.
 */
const drawTheChapters = (saved: ListeningProgress | null, onListen = jest.fn()) =>
  render(<TheChaptersToHear book={book} tracks={tracks} saved={saved} onListen={onListen} />);

beforeEach(() => {
  mockFake = aFakeAudiobookPlayer();
  jest.mocked(startAtChapter).mockClear();
});

const listenFrom = (title: string): string =>
  say('phone.aBook.aChapterToHear.listenFromTitle', { title });

describe('TheChaptersToHear', () => {
  it('lists every chapter with how long it lasts, none lit before the book is started', async () => {
    const drawn = await drawTheChapters(null);

    expect(drawn.getByRole('button', { name: listenFrom('Part 1') })).toBeTruthy();
    expect(drawn.getByRole('button', { name: listenFrom('The Institute') })).toBeTruthy();
    expect(drawn.getByRole('button', { name: listenFrom('The Passage') })).toBeTruthy();
    expect(drawn.getByText('10:00')).toBeTruthy();
    expect(drawn.getAllByText('5:00')).toHaveLength(2);
    expect(drawn.queryAllByRole('button', { selected: true })).toHaveLength(0);
  });

  it('lights the chapter where the listener stopped, and dims those before it', async () => {
    const drawn = await drawTheChapters(stoppedIn(SECOND_TRACK, 400));

    expect(
      drawn.getByRole('button', { name: listenFrom('The Passage'), selected: true }),
    ).toBeTruthy();
    expect(drawn.queryAllByRole('button', { selected: true })).toHaveLength(1);
    expect(drawn.getByText('−3:20')).toBeTruthy();
    expect(drawn.getByText('1').parent).toHaveStyle({ opacity: 0.45 });
    expect(drawn.getByText('2').parent).toHaveStyle({ opacity: 0.45 });
  });

  it('lights nothing once the book is finished', async () => {
    const drawn = await drawTheChapters(stoppedIn(SECOND_TRACK, 600, true));

    expect(drawn.queryAllByRole('button', { selected: true })).toHaveLength(0);
  });

  it('lights nothing where the place saved is in a track the book no longer has', async () => {
    const drawn = await drawTheChapters(stoppedIn('6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0c09', 400));

    expect(drawn.queryAllByRole('button', { selected: true })).toHaveLength(0);
  });

  it('follows the book while it is the one playing, over where it was last left', async () => {
    mockFake.player.open(book, tracks, null);
    mockFake.audio.fire('loadedmetadata');

    const drawn = await drawTheChapters(stoppedIn(SECOND_TRACK, 400));

    expect(drawn.getByRole('button', { name: listenFrom('Part 1'), selected: true })).toBeTruthy();
    expect(
      drawn.getByRole('button', { name: listenFrom('The Passage'), selected: false }),
    ).toBeTruthy();

    await act(() => {
      mockFake.audio.currentTime = 75;
      mockFake.audio.fire('timeupdate');
    });

    expect(drawn.getByText('−8:45')).toBeTruthy();
  });

  it('keeps to where it was left while another book is playing', async () => {
    const another = anAudiobook({ id: '9a1d2c3b-4e5f-4a6b-8c7d-0e1f2a3b4c5d' });

    mockFake.player.open(another.book, tracksOf(another.chapters), null);
    mockFake.audio.fire('loadedmetadata');

    const drawn = await drawTheChapters(stoppedIn(SECOND_TRACK, 400));

    expect(
      drawn.getByRole('button', { name: listenFrom('The Passage'), selected: true }),
    ).toBeTruthy();
  });

  it('starts the book at the chapter pressed, and says so', async () => {
    const onListen = jest.fn();
    const drawn = await drawTheChapters(null, onListen);

    await userEvent.press(drawn.getByRole('button', { name: listenFrom('The Institute') }));

    expect(startAtChapter).toHaveBeenCalledWith(mockFake.player, book, tracks, 1);
    expect(onListen).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheChaptersToHear.displayName).toBe('TheChaptersToHear');
  });
});
