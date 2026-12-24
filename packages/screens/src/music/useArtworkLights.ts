import { useEffect, useState } from 'react';
import { useLookedUpPicture } from '@ValenceClient/music/useLookedUpPicture';
import { readLights } from '@ValenceScreens/library/readLights';
import type { MoodLight } from '@ValenceLabs/core/components/MoodBackground/MoodBackground.types';

const NONE: readonly MoodLight[] = [];

/**
 * The lights a picture would cast — its colours, and where in it each one sits — read once the
 * picture has loaded, so a page can be lit by the artwork it is showing.
 *
 * @param asked - The picture, or nothing; one the server is still finding is read once it has.
 * @returns Its lights, or none until they have been read.
 */
const useArtworkLights = (asked: string | null): readonly MoodLight[] => {
  const { src } = useLookedUpPicture(asked);
  const [read, setRead] = useState<{ src: string; lights: readonly MoodLight[] } | null>(null);

  useEffect(() => {
    if (src === null) {
      return;
    }

    const picture = new Image();
    let isCurrent = true;

    picture.onload = () => {
      if (isCurrent) {
        setRead({ src, lights: readLights(picture) });
      }
    };

    picture.src = src;

    return () => {
      isCurrent = false;
    };
  }, [src]);

  return src !== null && read?.src === src ? read.lights : NONE;
};

export { useArtworkLights };
