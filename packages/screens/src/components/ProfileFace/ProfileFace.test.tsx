import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileFace } from './ProfileFace';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const PROFILE: ViewerProfile = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Marques',
  colour: '#3a8ee8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  language: null,
  isOwner: true,
  hasPin: false,
  mayRequest: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const pictureOf = (container: HTMLElement) => container.querySelector('img, video');

const theirPicture = (container: HTMLElement): Element => {
  const picture = pictureOf(container);

  if (picture === null) {
    throw new Error('Nothing is drawing a picture.');
  }

  return picture;
};

/**
 * Fails every try at drawing the picture, the first and both asked for again, so the face gives up
 * on it.
 *
 * @param container - Where the face is drawn.
 */
const failEveryTry = (container: HTMLElement): void => {
  vi.useFakeTimers();

  for (const wait of [1500, 3000]) {
    fireEvent.error(theirPicture(container));
    act(() => {
      vi.advanceTimersByTime(wait);
    });
  }

  fireEvent.error(theirPicture(container));
  vi.useRealTimers();
};

const createObjectURL = vi.fn().mockReturnValue('blob:chosen');
const revokeObjectURL = vi.fn();

Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });

beforeEach(() => {
  createObjectURL.mockClear().mockReturnValue('blob:chosen');
  revokeObjectURL.mockClear();
});

describe('ProfileFace', () => {
  it('draws the letter of somebody who has not chosen a picture', () => {
    render(<ProfileFace profile={PROFILE} />);

    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('draws the letter on their colour', () => {
    const { container } = render(<ProfileFace profile={PROFILE} />);

    expect(container.firstElementChild?.getAttribute('style')).toContain('rgb(58, 142, 232)');
  });

  it('draws a picture through Valence when there is one', () => {
    const { container } = render(
      <ProfileFace
        profile={{ ...PROFILE, avatar: { kind: 'drawn', style: 'bottts', seed: 'a' } }}
      />,
    );

    expect(pictureOf(container)?.getAttribute('src')).toContain('/api/profiles/');
  });

  it('draws a still photograph as a picture', () => {
    const { container } = render(
      <ProfileFace
        profile={{
          ...PROFILE,
          avatar: { kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false },
        }}
      />,
    );

    expect(pictureOf(container)?.tagName).toBe('IMG');
  });

  it('plays a moving picture, which an image tag would draw as nothing', () => {
    const { container } = render(
      <ProfileFace
        profile={{
          ...PROFILE,
          avatar: { kind: 'photo', isVideo: true, frame: null, hasFramedPicture: false },
        }}
      />,
    );

    expect(pictureOf(container)?.tagName).toBe('VIDEO');
  });

  it('falls back to the letter when the picture is not there to be drawn', () => {
    const { container } = render(
      <ProfileFace
        profile={{
          ...PROFILE,
          avatar: { kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false },
        }}
      />,
    );

    failEveryTry(container);

    expect(pictureOf(container)).toBeNull();
    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('falls back to the letter when a moving picture is not there either', () => {
    const { container } = render(
      <ProfileFace
        profile={{
          ...PROFILE,
          avatar: { kind: 'photo', isVideo: true, frame: null, hasFramedPicture: false },
        }}
      />,
    );

    failEveryTry(container);

    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('tries again once the picture has been changed', () => {
    const photo = {
      ...PROFILE,
      avatar: { kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false } as const,
    };
    const { container, rerender } = render(<ProfileFace profile={photo} />);

    failEveryTry(container);

    expect(pictureOf(container)).toBeNull();

    rerender(<ProfileFace profile={{ ...photo, updatedAt: '2026-02-02T00:00:00.000Z' }} />);

    expect(pictureOf(container)).not.toBeNull();
  });

  it('shows a picture somebody has chosen before they have kept it', () => {
    const { container } = render(
      <ProfileFace profile={PROFILE} pending={new File([''], 'me.webp', { type: 'image/webp' })} />,
    );

    expect(pictureOf(container)?.getAttribute('src')).toBe('blob:chosen');
  });

  it('plays a chosen picture that moves', () => {
    const { container } = render(
      <ProfileFace profile={PROFILE} pending={new File([''], 'me.webm', { type: 'video/webm' })} />,
    );

    expect(pictureOf(container)?.tagName).toBe('VIDEO');
  });

  it('releases a chosen picture rather than holding the file in memory', () => {
    const { unmount } = render(
      <ProfileFace profile={PROFILE} pending={new File([''], 'me.webp', { type: 'image/webp' })} />,
    );

    unmount();

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:chosen');
  });

  it('draws a decorative face, since the name beside it already says who it is', () => {
    const { container } = render(
      <ProfileFace
        profile={{
          ...PROFILE,
          avatar: { kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false },
        }}
      />,
    );

    expect(pictureOf(container)).toHaveAttribute('alt', '');
  });
});
