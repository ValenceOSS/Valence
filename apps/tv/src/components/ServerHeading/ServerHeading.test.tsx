import { createElement as mockCreateElement } from 'react';
import { Image as mockNativeImage } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { rememberServerAddress } from '@ValenceClient/session/serverAddress';
import { ServerHeading } from '@ValenceTv/components/ServerHeading/ServerHeading';

type MockImageProps = {
  source: { uri: string };
  onLoad?: () => void;
  onError?: () => void;
};

jest.mock('expo-image', () => ({
  Image: (props: MockImageProps) =>
    mockCreateElement(mockNativeImage, {
      source: { uri: props.source.uri },
      accessible: true,
      accessibilityRole: 'image',
      accessibilityLabel: props.source.uri,
      onLoad: props.onLoad,
      onError: props.onError,
    }),
}));

beforeEach(() => {
  rememberServerAddress('https://valence.test');
});

describe('ServerHeading', () => {
  it('heads what comes from a server with its name and its initial in its colour', async () => {
    const drawn = await render(
      <ServerHeading serverId={null} name="Loft" colour="#3a8ee8" pictureAt={null} />,
    );

    expect(drawn.getByText('Loft').parent).toHaveProp('accessibilityRole', 'header');
    expect(drawn.getByText('Loft')).toBeTruthy();
    expect(drawn.getByText('L').parent).toHaveStyle({ backgroundColor: '#3a8ee8' });
    expect(drawn.queryByRole('image')).toBeNull();
  });

  it('shows the picture this server’s admin gave it', async () => {
    const drawn = await render(
      <ServerHeading
        serverId={null}
        name="Loft"
        colour="#3a8ee8"
        pictureAt="2026-12-01T00:00:00.000Z"
      />,
    );
    const picture = drawn.getByRole('image');

    expect(picture).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('/api/linked-servers/identity/picture?v='),
    );

    await fireEvent(picture, 'load');

    expect(drawn.queryByText('L')).toBeNull();
  });

  it('shows the picture of a server linked to this one', async () => {
    const drawn = await render(
      <ServerHeading
        serverId="cabin"
        name="Cabin"
        colour="#e8503a"
        pictureAt="2026-12-01T00:00:00.000Z"
      />,
    );

    expect(drawn.getByRole('image')).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('/api/linked-servers/cabin/picture?v='),
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ServerHeading.displayName).toBe('ServerHeading');
  });
});
