import { useEffect, useRef } from 'react';
import { LiveTvPage } from '@ValenceScreens/components/LiveTvPage/LiveTvPage';
import { showcaseStillAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseStillAt';

/**
 * The app's live TV page, its player showing a still of what is on behind the button that starts it,
 * since the landing has no stream to play.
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
