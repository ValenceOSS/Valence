import { useEffect, useState } from 'react';

/**
 * Tries a picture that may not be there, and gives its address back once it has loaded.
 *
 * @param src - The picture to try, or nothing.
 * @returns The address once the picture has loaded, or null until then and where it never does.
 */
const useLoadedImage = (src: string | null): string | null => {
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
