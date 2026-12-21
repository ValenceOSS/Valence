import { Pause, Play } from '@keyline-icons/react/fill';
import { useState } from 'react';
import { say } from '@ValenceI18n/say';
import { Button } from '@ValenceLabs/core/components/Button/Button';

const PreviewPause = () => {
  const [paused, setPaused] = useState(false);
  return (
    <Button
      variant="glass"
      size="sm"
      icon={paused ? Play : Pause}
      label={paused ? say('labsScreens.playPreview') : say('labsScreens.pausePreview')}
      tooltip={false}
      onClick={() => setPaused((was) => !was)}
    />
  );
};
PreviewPause.displayName = 'PreviewPause';

export { PreviewPause };
