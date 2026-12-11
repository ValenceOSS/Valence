import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetTheMusicPlayer } from '@ValenceClient/music/theMusicPlayer';
import { forgetThePreviewPlayer } from '@ValenceClient/music/thePreviewPlayer';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { PreviewButton } from './PreviewButton';
import type { PreviewAudio } from '@ValenceClient/music/PreviewAudio';

afterEach(() => {
  forgetThePreviewPlayer();
  forgetTheMusicPlayer();
});

const anAudio = (): PreviewAudio => ({
  src: '',
  currentTime: 0,
  duration: Number.NaN,
  paused: true,
  play: () => Promise.resolve(),
  pause: () => {},
  addEventListener: () => {},
});

describe('PreviewButton', () => {
  it('plays a song’s preview and stops it again, saying which it will do', async () => {
    const audio = anAudio();

    installPlatform(aFakePlatform({ previewAudio: () => audio }));
    render(<PreviewButton src="/preview/glue" title="Glue" over="cover" />);

    await userEvent.click(screen.getByRole('button', { name: 'Play a preview of Glue' }));

    expect(audio.src).toBe('/preview/glue');

    await userEvent.click(screen.getByRole('button', { name: 'Stop the preview of Glue' }));

    expect(screen.getByRole('button', { name: 'Play a preview of Glue' })).toBeInTheDocument();
  });

  it('is not there for a song with no preview', () => {
    installPlatform(aFakePlatform({ previewAudio: anAudio }));

    const { container } = render(<PreviewButton src={null} title="Glue" over="number" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PreviewButton.displayName).toBe('PreviewButton');
  });
});
