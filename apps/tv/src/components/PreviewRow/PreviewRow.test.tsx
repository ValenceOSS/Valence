import { render, userEvent } from '@testing-library/react-native';
import { forgetTheMusicPlayer } from '@ValenceClient/music/theMusicPlayer';
import { forgetThePreviewPlayer } from '@ValenceClient/music/thePreviewPlayer';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { PreviewRow } from '@ValenceTv/components/PreviewRow/PreviewRow';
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

beforeEach(() => {
  forgetThePreviewPlayer();
});

afterEach(() => {
  forgetThePreviewPlayer();
  forgetTheMusicPlayer();
});

describe('PreviewRow', () => {
  it('plays the song’s preview when pressed, and stops it pressed again', async () => {
    const audio = anAudio();

    installPlatform(aFakePlatform({ previewAudio: () => audio }));

    const drawn = await render(
      <PreviewRow title="Glue" artist="Bicep" seconds={268} previewUrl="/preview/glue" />,
    );

    expect(drawn.getByText('Bicep · Not in your library')).toBeTruthy();
    expect(drawn.getByText('4:28')).toBeTruthy();

    await userEvent.press(drawn.getByLabelText('Play a preview of Glue'));

    expect(audio.src).toBe('/preview/glue');
    expect(drawn.getByTestId('preview-progress')).toBeTruthy();

    await userEvent.press(drawn.getByLabelText('Stop the preview of Glue'));

    expect(drawn.getByLabelText('Play a preview of Glue')).toBeTruthy();
  });

  it('is only words, which the remote passes by, where there is no preview', async () => {
    installPlatform(aFakePlatform({ previewAudio: anAudio }));

    const drawn = await render(
      <PreviewRow title="Glue" artist="Bicep" seconds={null} previewUrl={null} />,
    );

    expect(drawn.getByText('Glue')).toBeTruthy();
    expect(drawn.queryByLabelText('Play a preview of Glue')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PreviewRow.displayName).toBe('PreviewRow');
  });
});
