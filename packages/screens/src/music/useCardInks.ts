import { useEffect, useState } from 'react';
import { useLookedUpPicture } from '@ValenceClient/music/useLookedUpPicture';
import { inkOverPixels } from '@ValenceScreens/library/inkOverPixels';
import type { Ink } from '@ValenceScreens/library/inkOverPixels';

type CardInks = { mark: Ink; badge: Ink; name: Ink };

const READ_AT = 32;

const ALL_LIGHT: CardInks = { mark: 'light', badge: 'light', name: 'light' };

/**
 * Whether light or dark letters read best in each corner a card writes over its picture: the mark
 * at its top left, what kind of card it is at its top right, and its name at its foot. Until the
 * picture has loaded, and where it cannot be read, all three are light.
 *
 * @param asked - The picture across the card, or nothing. One the server is still finding is read
 *   once it has.
 * @returns The ink for the mark, the badge and the name.
 */
const useCardInks = (asked: string | null): CardInks => {
  const { src } = useLookedUpPicture(asked);
  const [read, setRead] = useState<{ src: string; inks: CardInks } | null>(null);

  useEffect(() => {
    if (src === null) {
      return;
    }

    let isCurrent = true;
    const picture = new Image();

    picture.crossOrigin = 'anonymous';
    picture.src = src;
    picture
      .decode()
      .then(() => {
        const canvas = document.createElement('canvas');

        canvas.width = READ_AT;
        canvas.height = READ_AT;

        const context = canvas.getContext('2d', { willReadFrequently: true });

        if (context === null || !isCurrent) {
          return;
        }

        const scale = Math.max(READ_AT / picture.naturalWidth, READ_AT / picture.naturalHeight);
        const width = picture.naturalWidth * scale;
        const height = picture.naturalHeight * scale;

        context.drawImage(picture, (READ_AT - width) / 2, (READ_AT - height) / 2, width, height);

        const pixels = context.getImageData(0, 0, READ_AT, READ_AT).data;

        setRead({
          src,
          inks: {
            mark: inkOverPixels(pixels, READ_AT, { x: 0.04, y: 0.04, width: 0.14, height: 0.12 }),
            badge: inkOverPixels(pixels, READ_AT, { x: 0.74, y: 0.04, width: 0.22, height: 0.12 }),
            name: inkOverPixels(pixels, READ_AT, { x: 0.04, y: 0.74, width: 0.6, height: 0.2 }),
          },
        });
      })
      .catch(() => undefined);

    return () => {
      isCurrent = false;
    };
  }, [src]);

  return read !== null && read.src === src ? read.inks : ALL_LIGHT;
};

export type { CardInks };

export { useCardInks };
