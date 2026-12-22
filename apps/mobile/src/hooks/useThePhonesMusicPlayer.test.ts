import { act, renderHook } from '@testing-library/react-native';
import { playersReplaced } from '@ValenceClient/players/playersReplaced';
import { aFakeMusicPlayerWith } from '@ValenceClient/testing/aFakeMusicPlayerWith';
import { useThePhonesMusicPlayer } from '@ValenceMobile/hooks/useThePhonesMusicPlayer';

let mockPlayer = aFakeMusicPlayerWith(jest.fn).player;

jest.mock('@ValenceMobile/music/thePhonesMusicPlayer', () => ({
  thePhonesMusicPlayer: () => mockPlayer,
}));

beforeEach(() => {
  mockPlayer = aFakeMusicPlayerWith(jest.fn).player;
});

describe('useThePhonesMusicPlayer', () => {
  it('hands over the phone’s music player', async () => {
    const { result } = await renderHook(() => useThePhonesMusicPlayer());

    expect(result.current).toBe(mockPlayer);
  });

  it('draws again with the next player once the last is let go', async () => {
    const first = mockPlayer;
    const { result } = await renderHook(() => useThePhonesMusicPlayer());
    const next = aFakeMusicPlayerWith(jest.fn).player;

    await act(async () => {
      mockPlayer = next;
      playersReplaced.tell();
      await Promise.resolve();
    });

    expect(result.current).toBe(next);
    expect(result.current).not.toBe(first);
  });
});
