import { render } from '@testing-library/react-native';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { ARemotePicture } from '@ValenceMobile/components/ARemotePicture/ARemotePicture';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { ATitlePoster } from './ATitlePoster';

jest.mock('@ValenceMobile/components/ARemotePicture/ARemotePicture', () => ({
  ARemotePicture: jest.fn(() => null),
}));

const FILM = '00000000-0000-4000-8000-0000000000f1';

/**
 * What the last poster drawn was asked to show.
 *
 * @returns The picture's props.
 */
const theLastPicture = () => {
  const props = jest.mocked(ARemotePicture).mock.calls.at(-1)?.[0];

  if (props === undefined) {
    throw new Error('No picture was drawn.');
  }

  return props;
};

beforeEach(() => {
  jest.mocked(ARemotePicture).mockClear();
});

describe('ATitlePoster', () => {
  it('draws a film’s own small poster', async () => {
    await render(<ATitlePoster mediaId={FILM} isOfTitle={false} />);

    expect(theLastPicture().uri).toBe(
      onThisServer(artworkUrl(FILM, 'poster', { isOfTitle: false, size: 'small' })),
    );
  });

  it('draws the show’s own poster for an episode standing for it', async () => {
    await render(<ATitlePoster mediaId={FILM} isOfTitle />);

    expect(theLastPicture().uri).toBe(
      onThisServer(artworkUrl(FILM, 'poster', { isOfTitle: true, size: 'small' })),
    );
  });

  it('leaves an empty card where there is no poster', async () => {
    await render(<ATitlePoster mediaId={null} isOfTitle={false} />);

    expect(ARemotePicture).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ATitlePoster.displayName).toBe('ATitlePoster');
  });
});
