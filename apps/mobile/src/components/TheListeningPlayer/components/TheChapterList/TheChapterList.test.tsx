import { render, userEvent } from '@testing-library/react-native';
import { tracksOf } from '@ValenceClient/books/tracksOf';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { aFakeAudiobookPlayer } from '@ValenceMobile/testing/aFakeAudiobookPlayer';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { TheChapterList } from './TheChapterList';

let mockFake = aFakeAudiobookPlayer();

jest.mock('@ValenceMobile/books/thePhonesAudiobookPlayer', () => ({
  thePhonesAudiobookPlayer: () => mockFake.player,
}));

beforeEach(() => {
  mockFake = aFakeAudiobookPlayer();

  const { book, chapters } = anAudiobook();

  mockFake.player.open(book, tracksOf(chapters), null);
  mockFake.audio.fire('loadedmetadata');
});

describe('TheChapterList', () => {
  it('heads the list with how many chapters there are, how long the book lasts and is left', async () => {
    mockFake.player.goToChapter(1);
    mockFake.player.setSpeed(2);

    const drawn = await render(<TheChapterList />);

    expect(drawn.getByText(say('common.chapters'))).toBeTruthy();
    expect(
      drawn.getByText(
        [
          sayCount('common.count.chapters', 3),
          sayCount('common.count.minutesShort', 20),
          say('common.durationLeft', { timeLeft: sayCount('common.count.minutesShort', 5) }),
        ].join(' · '),
      ),
    ).toBeTruthy();
  });

  it('lists every chapter in order, the one playing lit', async () => {
    mockFake.player.goToChapter(1);

    const drawn = await render(<TheChapterList />);

    expect(drawn.getByText('1')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Part 1', selected: false })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'The Institute', selected: true })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'The Passage', selected: false })).toBeTruthy();
    expect(drawn.getByText('3')).toBeTruthy();
    expect(drawn.getByText('−5:00')).toBeTruthy();
    expect(drawn.getByText('1').parent).toHaveStyle({ opacity: 0.45 });
  });

  it('goes to the start of the chapter pressed', async () => {
    const goingTo = jest.spyOn(mockFake.player, 'goToChapter');
    const drawn = await render(<TheChapterList />);

    await userEvent.press(drawn.getByRole('button', { name: 'The Passage' }));

    expect(goingTo).toHaveBeenCalledWith(2);
    expect(mockFake.player.read().bookPositionSeconds).toBe(900);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheChapterList.displayName).toBe('TheChapterList');
  });
});
