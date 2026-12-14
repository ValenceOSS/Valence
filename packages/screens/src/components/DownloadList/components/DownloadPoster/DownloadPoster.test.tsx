import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aFakeHeldFiles } from '@ValenceClient/testing/aFakeHeldFiles';
import { installATestClient } from '@ValenceScreens/testing/installATestClient';
import { DownloadPoster } from './DownloadPoster';

describe('DownloadPoster', () => {
  it('shows the server’s poster, the programme’s own for an episode', () => {
    const { container } = render(
      <DownloadPoster downloadId="d1" mediaId="e1" isEpisode hasKeptPoster={false} />,
    );
    const src = container.querySelector('img')?.getAttribute('src') ?? '';

    expect(src).toContain('/api/media/e1/image/poster');
    expect(src).toContain('of=title');
  });

  it('shows the poster kept beside the file where there is one', () => {
    installATestClient({ held: aFakeHeldFiles([]).held });

    const { container } = render(
      <DownloadPoster downloadId="d1" mediaId="f1" isEpisode={false} hasKeptPoster />,
    );

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/held/d1/poster');
  });

  it('keeps an empty frame where the picture cannot be read', () => {
    const { container } = render(
      <DownloadPoster downloadId="d1" mediaId="f1" isEpisode={false} hasKeptPoster={false} />,
    );
    const picture = container.querySelector('img');

    if (picture !== null) {
      fireEvent.error(picture);
    }

    expect(container.querySelector('img')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DownloadPoster.displayName).toBe('DownloadPoster');
  });
});
