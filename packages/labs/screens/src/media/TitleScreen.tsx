import { useState } from 'react';
import type { Film } from '@ValenceLabs/screens/media/Film.types';
import { HomeScreen } from '@ValenceLabs/screens/media/HomeScreen';
import { TitleDialog } from '@ValenceLabs/screens/media/TitleDialog';
import type { TitleScreenProps } from '@ValenceLabs/screens/media/TitleScreen.types';

const TitleScreen = ({ film: first, like, cast, ...home }: TitleScreenProps) => {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [film, setFilm] = useState(first);
  const [open, setOpen] = useState(true);
  const show = (next: Film) => {
    setFilm(next);
    setOpen(true);
  };
  return (
    <HomeScreen {...home} held frame={setFrame} onOpen={show}>
      {frame === null ? null : (
        <TitleDialog
          film={film}
          like={like}
          cast={cast}
          open={open}
          onClose={() => setOpen(false)}
          onOpen={show}
          frame={frame}
        />
      )}
    </HomeScreen>
  );
};
TitleScreen.displayName = 'TitleScreen';

export { TitleScreen };
