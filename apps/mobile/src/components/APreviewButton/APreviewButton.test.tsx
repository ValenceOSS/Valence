import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { forgetTheMusicPlayer } from '@ValenceClient/music/theMusicPlayer';
import { forgetThePreviewPlayer } from '@ValenceClient/music/thePreviewPlayer';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { APreviewButton } from './APreviewButton';
import type { PreviewAudio } from '@ValenceClient/music/PreviewAudio';

const anAudio = (): PreviewAudio => ({
  src: '',
  currentTime: 0,
  duration: Number.NaN,
  paused: true,
  play: () => Promise.resolve(),
  pause: () => undefined,
  addEventListener: () => undefined,
});

afterEach(() => {
  forgetThePreviewPlayer();
  forgetTheMusicPlayer();
});

describe('APreviewButton', () => {
  it('plays a song’s preview and stops it again, saying which it will do', async () => {
    const audio = anAudio();

    forgetThePreviewPlayer();
    installPlatform(aFakePlatform({ previewAudio: () => audio }));

    const drawn = await render(<APreviewButton src="/preview/glue" title="Glue" over="cover" />);

    await fireEvent.press(drawn.getByLabelText('Play a preview of Glue'));

    expect(audio.src).toBe('/preview/glue');
    expect(drawn.getByTestId('preview-progress')).toBeTruthy();

    await fireEvent.press(drawn.getByLabelText('Stop the preview of Glue'));

    expect(drawn.getByLabelText('Play a preview of Glue')).toBeTruthy();
  });

  it('draws what stands in its place for a song with no preview', async () => {
    forgetThePreviewPlayer();
    installPlatform(aFakePlatform({ previewAudio: anAudio }));

    const drawn = await render(
      <APreviewButton src={null} title="Glue" over="number" otherwise={<Text>7</Text>} />,
    );

    expect(drawn.queryByLabelText('Play a preview of Glue')).toBeNull();
    expect(drawn.getByText('7')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(APreviewButton.displayName).toBe('APreviewButton');
  });
});
