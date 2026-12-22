import { useEffect, useRef } from 'react';
import { LiveTvPage } from '@ValenceScreens/components/LiveTvPage/LiveTvPage';
import { showcaseStillAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseStillAt';

const HAVE_ENOUGH_DATA = 4;

/**
 * The app's live TV page, its player holding a still of what is on as though it were playing, since the
 * landing has no stream to play and the player would otherwise say the channel sent nothing.
 */
const LiveFeature = () => {
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = page.current;
    const still = showcaseStillAt(Date.now());

    if (element === null || still === null) {
      return;
    }

    const showStill = () => {
      element.querySelectorAll('video').forEach((video) => {
        if (video.poster === '') {
          video.poster = still;
          Object.defineProperty(video, 'readyState', { value: HAVE_ENOUGH_DATA });
          video.dispatchEvent(new Event('playing'));
        }
      });
    };
    const watching = new MutationObserver(showStill);

    showStill();
    watching.observe(element, { childList: true, subtree: true });

    return () => watching.disconnect();
  }, []);

  return (
    <div ref={page}>
      <LiveTvPage />
    </div>
  );
};

LiveFeature.displayName = 'LiveFeature';

export { LiveFeature };
