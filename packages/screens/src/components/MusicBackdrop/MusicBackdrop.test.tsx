import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MusicBackdrop } from './MusicBackdrop';

const pictureIn = (container: HTMLElement) => container.querySelector('img');

describe('MusicBackdrop', () => {
  it('melts a cover into colour unless told otherwise', () => {
    const { container } = render(<MusicBackdrop src="/cover.jpg" />);

    expect(pictureIn(container)?.className).toContain('blur-3xl');
  });

  it('shows a photograph as it is, or dimmed and softened where it stands behind something', () => {
    const sharp = pictureIn(render(<MusicBackdrop src="/artist.jpg" look="sharp" />).container);
    const behind = pictureIn(render(<MusicBackdrop src="/artist.jpg" look="behind" />).container);

    expect(sharp?.className).not.toContain('blur');
    expect(sharp?.className).not.toContain('brightness');
    expect(behind?.className).toContain('brightness-[0.45]');
    expect(behind?.className).toContain('blur-[3px]');
  });

  it('draws nothing where there is no picture, or it will not load', () => {
    expect(pictureIn(render(<MusicBackdrop src={null} />).container)).toBeNull();

    const { container } = render(<MusicBackdrop src="/missing.jpg" />);
    const picture = pictureIn(container);

    if (picture !== null) {
      fireEvent.error(picture);
    }

    expect(pictureIn(container)).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicBackdrop.displayName).toBe('MusicBackdrop');
  });
});
