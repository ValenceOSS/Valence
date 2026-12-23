import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TILE_CORNERS } from '@ValenceScreens/components/FaceCircle/TILE_CORNERS';
import { FaceCircle } from './FaceCircle';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const createObjectURL = vi.fn().mockReturnValue('blob:chosen');
const revokeObjectURL = vi.fn();

Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });

const loaded = (container: HTMLElement, width: number, height: number): HTMLImageElement => {
  const picture = container.querySelector('img');

  if (picture === null) {
    throw new Error('Nothing is drawing a picture.');
  }

  Object.defineProperty(picture, 'naturalWidth', { configurable: true, value: width });
  Object.defineProperty(picture, 'naturalHeight', { configurable: true, value: height });
  fireEvent.load(picture);

  return picture;
};

beforeEach(() => {
  createObjectURL.mockClear().mockReturnValue('blob:chosen');
  revokeObjectURL.mockClear();
});

describe('FaceCircle', () => {
  it('draws the letter of a name that has no picture', () => {
    render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{ kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED }}
        source="/nowhere"
      />,
    );

    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('is a circle unless it is asked to be a tile, and stands off the page only when lifted', () => {
    const face = {
      name: 'Marques',
      colour: '#3a8ee8',
      avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
      source: '/x',
    } as const;
    const { container, rerender } = render(<FaceCircle {...face} />);

    expect(container.firstElementChild).toHaveClass('rounded-full');
    expect(container.firstElementChild).not.toHaveClass('shadow-lg');

    rerender(<FaceCircle {...face} shape="tile" isLifted />);

    expect(container.firstElementChild).toHaveClass(TILE_CORNERS, 'shadow-lg');
  });

  it('loads from wherever it was told to, rather than working an address out', () => {
    const { container } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{ kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false }}
        source="/api/somewhere/else"
      />,
    );

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/somewhere/else');
  });

  it('paints the colour behind a drawn avatar drawn on it, and nothing behind one drawn clear', () => {
    const drawn = (isOnColour: boolean) =>
      render(
        <FaceCircle
          name="Marques"
          colour="#3a8ee8"
          avatar={{
            kind: 'drawn',
            style: 'thumbs',
            seed: 'marques',
            ...(isOnColour ? { isOnColour: true } : {}),
          }}
          source="/api/profiles/avatars/thumbs?seed=marques"
        />,
      ).container.firstElementChild;

    expect(drawn(true)).toHaveStyle({ backgroundColor: '#3a8ee8' });
    expect(drawn(false)).not.toHaveStyle({ backgroundColor: '#3a8ee8' });
  });

  it('draws a moving picture as a video rather than an image', () => {
    const { container } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{ kind: 'photo', isVideo: true, frame: null, hasFramedPicture: false }}
        source="/api/somewhere/else"
      />,
    );

    expect(container.querySelector('video')).not.toBeNull();
  });

  it('plays a moving picture round and round for somebody who has not asked for stillness', () => {
    const { container } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{ kind: 'photo', isVideo: true, frame: null, hasFramedPicture: false }}
        source="/api/somewhere/else"
      />,
    );

    expect(container.querySelector('video')).toHaveAttribute('autoplay');
    expect(container.querySelector('video')).toHaveAttribute('loop');
  });

  it('holds a moving picture on its first frame for somebody who asked for less motion', () => {
    const asking = vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });

    const { container } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{ kind: 'photo', isVideo: true, frame: null, hasFramedPicture: false }}
        source="/api/somewhere/else"
      />,
    );
    const video = container.querySelector('video');

    expect(video).not.toHaveAttribute('autoplay');
    expect(video).not.toHaveAttribute('loop');
    expect(video).toHaveAttribute('src', '/api/somewhere/else#t=0.001');

    asking.mockRestore();
  });

  it('keeps the letter from a reader, so a face beside its name is not read out twice', () => {
    render(
      <FaceCircle
        name="Amara Okafor"
        colour="#3a8ee8"
        avatar={{ kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED }}
        source="/nowhere"
      />,
    );

    expect(screen.getByText('A')).toHaveAttribute('aria-hidden', 'true');
  });

  it('falls back to the letter when the picture cannot be loaded', () => {
    const { container } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{ kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false }}
        source="/api/gone"
      />,
    );

    const picture = container.querySelector('img');

    if (picture === null) {
      throw new Error('Nothing is drawing a picture.');
    }

    vi.useFakeTimers();

    for (const wait of [1500, 3000]) {
      fireEvent.error(container.querySelector('img') ?? picture);
      act(() => {
        vi.advanceTimersByTime(wait);
      });
    }

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/gone?try=2');

    fireEvent.error(container.querySelector('img') ?? picture);
    vi.useRealTimers();

    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('tries again once the address changes, rather than staying broken', () => {
    const { container, rerender } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{ kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false }}
        source="/api/gone?v=1"
      />,
    );

    const picture = container.querySelector('img');

    if (picture === null) {
      throw new Error('Nothing is drawing a picture.');
    }

    fireEvent.error(picture);

    rerender(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{ kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false }}
        source="/api/gone?v=2"
      />,
    );

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/gone?v=2');
  });

  it('draws a picture being uploaded before the server has taken it', () => {
    const { container } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{ kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED }}
        source="/api/gone"
        pending={new File(['bytes'], 'face.png', { type: 'image/png' })}
      />,
    );

    expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:chosen');
  });

  it('asks the server for the square it framed, and draws it as it comes', () => {
    const { container } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{
          kind: 'photo',
          isVideo: false,
          frame: { zoom: 2, x: 1, y: 0 },
          hasFramedPicture: true,
        }}
        source="/api/profiles/p1/avatar?v=1"
      />,
    );
    const picture = container.querySelector('img');

    expect(picture?.getAttribute('src')).toBe('/api/profiles/p1/avatar?v=1&framed=1');
    expect(picture?.style.transform).toBe('');
  });

  it('frames a picture itself where the server does not', () => {
    const { container } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{
          kind: 'photo',
          isVideo: false,
          frame: { zoom: 1, x: 1, y: 0 },
          hasFramedPicture: false,
        }}
        source="/api/profiles/p1/avatar?v=1"
      />,
    );
    const picture = loaded(container, 2000, 1000);

    expect(picture.getAttribute('src')).toBe('/api/profiles/p1/avatar?v=1');
    expect(picture.style.left).toBe('-100%');
    expect(picture.style.width).toBe('200%');
  });

  it('moves a picture being chosen as its frame is moved, before it is uploaded', () => {
    const { container } = render(
      <FaceCircle
        name="Marques"
        colour="#3a8ee8"
        avatar={{
          kind: 'photo',
          isVideo: false,
          frame: { zoom: 1, x: -1, y: 0 },
          hasFramedPicture: true,
        }}
        source="/api/profiles/p1/avatar?v=1"
        pending={new File(['bytes'], 'face.png', { type: 'image/png' })}
      />,
    );
    const picture = loaded(container, 2000, 1000);

    expect(picture.getAttribute('src')).toBe('blob:chosen');
    expect(picture.style.left).toBe('0%');
  });
});
