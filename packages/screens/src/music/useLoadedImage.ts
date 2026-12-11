import { useEffect, useState } from 'react';
import { useLookedUpPicture } from '@ValenceClient/music/useLookedUpPicture';

/**
 * Tries a picture that may not be there, and gives its address back once it has loaded.
 *
 * @param asked - The picture to try, or nothing; one the server is still finding is tried once it
 *   has.
 * @returns The address once the picture has loaded, or null until then and where it never does.
 */
const useLoadedImage = (asked: string | null): string | null => {
  const { src } = useLookedUpPicture(asked);
  const [loaded, setLoaded] = useState<string | null>(null);

  useEffect(() => {
    if (src === null) {
      return;
    }

    let isCurrent = true;
    const image = new Image();

    image.onload = () => {
      if (isCurrent) {
        setLoaded(src);
      }
    };
    image.src = src;

    return () => {
      isCurrent = false;
    };
  }, [src]);

  return loaded === src ? loaded : null;
};

export { useLoadedImage };
