import { Play } from '@keyline-icons/react/fill';
import { say } from '@ValenceI18n/say';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { Film } from '@ValenceLabs/screens/media/Film.types';

const PlayButton = ({ film }: { film: Film }) => (
  <Button variant="primary" size="lg" icon={Play} progress={film.watched}>
    {film.position === undefined
      ? say('common.play')
      : say('common.resumeFromResume', { resume: film.position })}
  </Button>
);
PlayButton.displayName = 'PlayButton';

export { PlayButton };
