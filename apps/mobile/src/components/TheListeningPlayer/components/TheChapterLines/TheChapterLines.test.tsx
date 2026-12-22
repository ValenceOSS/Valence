import { render, userEvent } from '@testing-library/react-native';
import { tracksOf } from '@ValenceClient/books/tracksOf';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { aFakeAudiobookPlayer } from '@ValenceMobile/testing/aFakeAudiobookPlayer';
import { TheChapterLines } from './TheChapterLines';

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

describe('TheChapterLines', () => {
  it('draws a line for every chapter, the one playing lit', async () => {
    mockFake.player.goToChapter(1);

    const drawn = await render(<TheChapterLines />);

    expect(drawn.getByRole('button', { name: 'Part 1', selected: false })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'The Institute', selected: true })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'The Passage', selected: false })).toBeTruthy();
  });

  it('goes to the chapter pressed, then says it was chosen', async () => {
    const onChosen = jest.fn();
    const drawn = await render(<TheChapterLines onChosen={onChosen} />);

    await userEvent.press(drawn.getByRole('button', { name: 'The Passage' }));

    expect(mockFake.player.read().bookPositionSeconds).toBe(900);
    expect(onChosen).toHaveBeenCalledTimes(1);
  });
});
