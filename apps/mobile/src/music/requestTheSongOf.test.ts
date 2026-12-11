import { theSheetsAsked } from '@ValenceMobile/platform/theSheetsAsked';
import { Alert } from 'react-native';
import { askForSong } from '@ValenceClient/requests/askForSong';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { requestTheAlbumOf } from '@ValenceMobile/music/requestTheAlbumOf';
import { requestTheSongOf } from './requestTheSongOf';

jest.mock('@ValenceClient/requests/askForSong');
jest.mock('@ValenceMobile/music/requestTheAlbumOf');

const SONG = { title: 'Low Tide', artist: 'Mara Quill', album: 'Coastal', releaseId: null };

const alert = jest.spyOn(Alert, 'alert');

/**
 * Lets every promise waiting settle.
 */
const settle = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
  alert.mockReset().mockImplementation(jest.fn());
  jest.mocked(askForSong).mockReset();
  jest.mocked(requestTheAlbumOf).mockReset().mockResolvedValue(undefined);
});

describe('requestTheSongOf', () => {
  it('looks for the album straight away where the server cannot fetch a song on its own', () => {
    const onRequested = jest.fn();
    const sheet = jest.spyOn(theSheetsAsked(), 'ask');

    requestTheSongOf(SONG, false, onRequested);

    expect(sheet).not.toHaveBeenCalled();
    expect(requestTheAlbumOf).toHaveBeenCalledWith(SONG, onRequested);
  });

  it('offers the song first, and asks for it alone', async () => {
    const onRequested = jest.fn();

    jest.mocked(askForSong).mockResolvedValue({ kind: 'asked', request: aMediaRequest() });

    const sheet = jest.spyOn(theSheetsAsked(), 'ask').mockImplementation((_, told) => {
      told(0);
    });

    requestTheSongOf(SONG, true, onRequested);
    await settle();

    expect(sheet.mock.calls[0]?.[0].options).toEqual(['This song', 'Whole album', 'Cancel']);
    expect(askForSong).toHaveBeenCalledWith(SONG, undefined);
    expect(onRequested).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0]?.[0]).toBe('“Low Tide” requested');
  });

  it('looks for the album when the whole album is chosen', () => {
    const onRequested = jest.fn();

    jest.spyOn(theSheetsAsked(), 'ask').mockImplementation((_, told) => {
      told(1);
    });

    requestTheSongOf(SONG, true, onRequested);

    expect(askForSong).not.toHaveBeenCalled();
    expect(requestTheAlbumOf).toHaveBeenCalledWith(SONG, onRequested);
  });

  it('says a song cannot be found on its own, and offers its album', async () => {
    jest.mocked(askForSong).mockResolvedValue({ kind: 'notAlone' });
    jest.spyOn(theSheetsAsked(), 'ask').mockImplementation((_, told) => {
      told(0);
    });

    requestTheSongOf(SONG, true, jest.fn());
    await settle();

    expect(alert.mock.calls[0]?.[0]).toMatch(/can’t find that song on an album/u);

    alert.mock.calls[0]?.[2]?.[0]?.onPress?.();

    expect(requestTheAlbumOf).toHaveBeenCalledTimes(1);
  });

  it('says why the song was refused', async () => {
    jest.mocked(askForSong).mockResolvedValue({ kind: 'refused', message: 'Not now.' });
    jest.spyOn(theSheetsAsked(), 'ask').mockImplementation((_, told) => {
      told(0);
    });

    requestTheSongOf(SONG, true, jest.fn());
    await settle();

    expect(alert).toHaveBeenCalledWith('Not now.');
  });
});
