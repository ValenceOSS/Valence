import { render } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { AServerFace } from './AServerFace';

const MARQUES = '00000000-0000-4000-8000-00000000c0de';

/**
 * Every picture drawn.
 *
 * @returns The pictures.
 */
const thePictures = () => theDrawnRoot().queryAll((node) => node.type === 'Image');

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => 'http://192.168.1.36:8420' }));
});

describe('AServerFace', () => {
  it('stands a server with no picture in for its initial, with no name beneath', async () => {
    const drawn = await render(
      <AServerFace serverId={MARQUES} name="Marques" colour="#e8503a" pictureAt={null} side={18} />,
    );

    expect(drawn.getByText('M')).toBeTruthy();
    expect(drawn.queryByText('Marques')).toBeNull();
    expect(thePictures()).toHaveLength(0);
  });

  it('draws a linked server’s picture from this server’s copy of it, by when it changed', async () => {
    await render(
      <AServerFace
        serverId={MARQUES}
        name="Marques"
        colour="#e8503a"
        pictureAt="2026-12-01T10:00:00.000Z"
        side={18}
      />,
    );

    const [picture] = thePictures();

    expect(JSON.stringify(picture?.props.source)).toContain(
      `/api/linked-servers/${MARQUES}/picture?v=${encodeURIComponent('2026-12-01T10:00:00.000Z')}`,
    );
  });

  it('draws this server’s own picture where it names no server', async () => {
    await render(
      <AServerFace
        serverId={null}
        name="Home"
        colour="#3a8ee8"
        pictureAt="2026-12-01T10:00:00.000Z"
        side={18}
      />,
    );

    const [picture] = thePictures();

    expect(JSON.stringify(picture?.props.source)).toContain('/api/linked-servers/identity/picture');
  });

  it('draws a round face at the size asked', async () => {
    await render(
      <AServerFace serverId={null} name="Home" colour="#3a8ee8" pictureAt={null} side={18} />,
    );

    expect(theDrawnRoot()).toHaveStyle({
      width: 18,
      height: 18,
      borderRadius: 9,
      overflow: 'hidden',
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AServerFace.displayName).toBe('AServerFace');
  });
});
