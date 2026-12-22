import { act, renderHook } from '@testing-library/react-native';
import { playersReplaced } from '@ValenceClient/players/playersReplaced';
import { useThePhonesAudiobookPlayer } from '@ValenceMobile/hooks/useThePhonesAudiobookPlayer';
import { aFakeAudiobookPlayer } from '@ValenceMobile/testing/aFakeAudiobookPlayer';

let mockFake = aFakeAudiobookPlayer();

jest.mock('@ValenceMobile/books/thePhonesAudiobookPlayer', () => ({
  thePhonesAudiobookPlayer: () => mockFake.player,
}));

beforeEach(() => {
  mockFake = aFakeAudiobookPlayer();
});

describe('useThePhonesAudiobookPlayer', () => {
  it('hands over the phone’s audiobook player', async () => {
    const { result } = await renderHook(() => useThePhonesAudiobookPlayer());

    expect(result.current).toBe(mockFake.player);
  });

  it('draws again with the next player once the last is let go', async () => {
    const first = mockFake.player;
    const { result } = await renderHook(() => useThePhonesAudiobookPlayer());
    const next = aFakeAudiobookPlayer();

    await act(async () => {
      mockFake = next;
      playersReplaced.tell();
      await Promise.resolve();
    });

    expect(result.current).toBe(next.player);
    expect(result.current).not.toBe(first);
  });
});
