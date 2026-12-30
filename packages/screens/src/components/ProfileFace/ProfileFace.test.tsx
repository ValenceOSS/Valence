import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileFace } from './ProfileFace';
import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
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
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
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

  it('marks a kids’ profile with a pram in the corner, sized with the face', () => {
    const { container } = render(
      <ProfileFace profile={{ ...PROFILE, isKids: true }} className="size-16" />,
    );

    expect(screen.getByRole('img', { name: 'Child profile' })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="marked-face"]')).toHaveClass('size-16');
  });

  it('marks nothing on any other profile', () => {
    render(<ProfileFace profile={PROFILE} />);

    expect(screen.queryByRole('img', { name: 'Child profile' })).not.toBeInTheDocument();
  });

  it('marks a PIN, or the want of one, only where asked', () => {
    const { rerender } = render(<ProfileFace profile={{ ...PROFILE, hasPin: true }} showsPin />);

    expect(screen.getByRole('img', { name: 'Has a PIN' })).toBeInTheDocument();

    rerender(<ProfileFace profile={{ ...PROFILE, hasPin: false, needsAPin: true }} showsPin />);

    expect(screen.getByRole('img', { name: 'PIN setup required' })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="marked-face"] > :first-child')).toHaveClass(
      'grayscale',
    );

    rerender(<ProfileFace profile={{ ...PROFILE, hasPin: true }} />);

    expect(screen.queryByRole('img', { name: 'Has a PIN' })).not.toBeInTheDocument();
  });

  it('marks a kids’ profile’s pram beside its PIN, both over the lower right corner', () => {
    render(<ProfileFace profile={{ ...PROFILE, isKids: true, hasPin: true }} showsPin />);

    expect(screen.getByRole('img', { name: 'Child profile' }).parentElement).toHaveClass(
      'end-[26%]',
    );
    expect(screen.getByRole('img', { name: 'Has a PIN' }).parentElement).toHaveClass('-end-[4%]');
  });

  it('puts a kids’ profile’s pram at the corner itself where there is no PIN to show', () => {
    render(<ProfileFace profile={{ ...PROFILE, isKids: true }} />);

    expect(screen.getByRole('img', { name: 'Child profile' }).parentElement).toHaveClass(
      '-end-[4%]',
    );
  });

  it('marks nothing where asked to draw the face alone', () => {
    render(
      <ProfileFace profile={{ ...PROFILE, isKids: true, hasPin: true }} showsPin isUnmarked />,
    );

    expect(screen.queryByRole('img', { name: 'Child profile' })).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Has a PIN' })).not.toBeInTheDocument();
  });

  it('marks nothing of a profile with no PIN that needs none', () => {
    const { container } = render(<ProfileFace profile={{ ...PROFILE, hasPin: false }} showsPin />);

    expect(container.querySelector('[data-slot="marked-face"]')).toBeNull();
  });
});
