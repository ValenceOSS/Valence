import { useLayoutEffect, useRef } from 'react';
import { LiveTvPage } from '@ValenceScreens/components/LiveTvPage/LiveTvPage';
import { SHOWCASE_TUNING } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_TUNING';
import { showcaseStillAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseStillAt';

const HAVE_ENOUGH_DATA = 4;

/**
 * The app's live TV page, its player holding a still of what is on as though it were playing, since
 * the landing has no stream to play and the player would otherwise say the channel sent nothing.
 * The still goes up as the player asks for its channel, once it is listening for pictures.
 */
const LiveFeature = () => {
  const page = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const showStill = () => {
      const still = showcaseStillAt(Date.now());

      page.current?.querySelectorAll('video').forEach((video) => {
        if (still !== null) {
          video.poster = still;
        }

        Object.defineProperty(video, 'readyState', {
          configurable: true,
          value: HAVE_ENOUGH_DATA,
        });
        video.dispatchEvent(new Event('playing'));
      });
    };

    window.addEventListener(SHOWCASE_TUNING, showStill);

    return () => {
      window.removeEventListener(SHOWCASE_TUNING, showStill);
    };
  }, []);

  return (
    <div ref={page}>
      <LiveTvPage />
    </div>
  );
};

LiveFeature.displayName = 'LiveFeature';

export { LiveFeature };
