import { Alert } from 'react-native';
import { askForSong } from '@ValenceClient/requests/askForSong';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { requestTheAlbumOf } from '@ValenceNative/requests/requestTheAlbumOf';
import { requestTheSongOf } from './requestTheSongOf';
import type { ChooseOne } from './ChooseOne';

jest.mock('@ValenceClient/requests/askForSong');
jest.mock('@ValenceNative/requests/requestTheAlbumOf');

const SONG = { title: 'Low Tide', artist: 'Mara Quill', album: 'Coastal', releaseId: null };

const alert = jest.spyOn(Alert, 'alert');

/**
 * Lets every promise waiting settle.
 */
const settle = () =>
  new Promise<void>((resolve) => {
    setImmediate(resolve);
  });

beforeEach(() => {
  alert.mockReset().mockImplementation(jest.fn());
  jest.mocked(askForSong).mockReset();
  jest.mocked(requestTheAlbumOf).mockReset().mockResolvedValue(undefined);
});

describe('requestTheSongOf', () => {
  it('looks for the album straight away where the server cannot fetch a song on its own', () => {
    const onRequested = jest.fn();
    const sheet = jest.fn<void, Parameters<ChooseOne>>();

    requestTheSongOf(SONG, false, sheet, onRequested);

    expect(sheet).not.toHaveBeenCalled();
    expect(requestTheAlbumOf).toHaveBeenCalledWith(SONG, sheet, onRequested);
  });

  it('offers the song first, and asks for it alone', async () => {
    const onRequested = jest.fn();

    jest.mocked(askForSong).mockResolvedValue({ kind: 'asked', request: aMediaRequest() });

    const sheet = jest.fn<void, Parameters<ChooseOne>>((_, told) => {
      told(0);
    });

    requestTheSongOf(SONG, true, sheet, onRequested);
    await settle();

    expect(sheet.mock.calls[0]?.[0].options).toEqual(['This song', 'Whole album', 'Cancel']);
    expect(askForSong).toHaveBeenCalledWith(SONG, undefined);
    expect(onRequested).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0]?.[0]).toBe('“Low Tide” requested');
  });

  it('looks for the album when the whole album is chosen', () => {
    const onRequested = jest.fn();

    const sheet = jest.fn<void, Parameters<ChooseOne>>((_, told) => {
      told(1);
    });

    requestTheSongOf(SONG, true, sheet, onRequested);

    expect(askForSong).not.toHaveBeenCalled();
    expect(requestTheAlbumOf).toHaveBeenCalledWith(SONG, sheet, onRequested);
  });

  it('says a song cannot be found on its own, and offers its album', async () => {
    jest.mocked(askForSong).mockResolvedValue({ kind: 'notAlone' });
    const sheet = jest.fn<void, Parameters<ChooseOne>>((_, told) => {
      told(0);
    });

    requestTheSongOf(SONG, true, sheet, jest.fn());
    await settle();

    expect(alert.mock.calls[0]?.[0]).toMatch(/can’t find that song on an album/u);

    alert.mock.calls[0]?.[2]?.[0]?.onPress?.();

    expect(requestTheAlbumOf).toHaveBeenCalledTimes(1);
  });

  it('says why the song was refused', async () => {
    jest.mocked(askForSong).mockResolvedValue({ kind: 'refused', message: 'Not now.' });
    const sheet = jest.fn<void, Parameters<ChooseOne>>((_, told) => {
      told(0);
    });

    requestTheSongOf(SONG, true, sheet, jest.fn());
    await settle();

    expect(alert).toHaveBeenCalledWith('Not now.');
  });
});
