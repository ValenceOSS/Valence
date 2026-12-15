import { useState } from 'react';
import { MusicPage } from '@ValenceScreens/components/MusicPage/MusicPage';
import { NowPlayingBar } from '@ValenceScreens/components/NowPlayingBar/NowPlayingBar';
import { saveMusicPanelCollapsed } from '@ValenceScreens/music/musicPanelCollapsed';
import { aShowcasePlayer } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/aShowcasePlayer';

/**
 * The app's music page with its side panel closed and a song paused in the bar along its foot.
 */
const PlayingMusicPage = () => {
  const [player] = useState(() => {
    saveMusicPanelCollapsed(true);

    return aShowcasePlayer();
  });

  return (
    <>
      <MusicPage />
      <NowPlayingBar player={player} />
    </>
  );
};

PlayingMusicPage.displayName = 'PlayingMusicPage';

export { PlayingMusicPage };
