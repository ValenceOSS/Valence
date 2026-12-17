import {
  CircleCheck,
  Heart,
  MoreHorizontal,
  RotateCcw,
  Share,
  SquarePlay,
  X,
} from '@keyline-icons/react';
import { Heart as HeartFill, Play } from '@keyline-icons/react/fill';
import { useState } from 'react';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { useArtworkLights } from '@ValenceLabs/core/components/MoodBackground/useArtworkLights';
import { PreviewCard } from '@ValenceLabs/core/components/PreviewCard/PreviewCard';
import { ScrollArea } from '@ValenceLabs/core/components/ScrollArea/ScrollArea';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { filmOf } from '@ValenceLabsSite/pages/media/filmOf';
import type { Film } from '@ValenceLabsSite/pages/media/Film.types';
import { HomeScreen } from '@ValenceLabsSite/pages/media/HomeScreen';
import { PosterTile } from '@ValenceLabsSite/pages/media/PosterTile';
import { TitleBadges } from '@ValenceLabsSite/pages/media/TitleBadges';
import { TitleGenres } from '@ValenceLabsSite/pages/media/TitleGenres';
import { TitleMeta } from '@ValenceLabsSite/pages/media/TitleMeta';
import { TitleMenu } from '@ValenceLabsSite/pages/media/TitleMenu';
import { TitlePreview } from '@ValenceLabsSite/pages/media/TitlePreview';
import '@ValenceLabsSite/pages/media/media.css';

const LIKE = [
  'arrival',
  'dune-part-two',
  'interstellar',
  'inception',
  'oppenheimer',
  'the-dark-knight',
  'parasite',
  'fight-club',
].map(filmOf);
const CAST = [
  { name: 'Ryan Gosling', role: 'K' },
  { name: 'Harrison Ford', role: 'Rick Deckard' },
  { name: 'Ana de Armas', role: 'Joi' },
  { name: 'Sylvia Hoeks', role: 'Luv' },
  { name: 'Robin Wright', role: 'Lt. Joshi' },
  { name: 'Jared Leto', role: 'Niander Wallace' },
  { name: 'Dave Bautista', role: 'Sapper Morton' },
  { name: 'Mackenzie Davis', role: 'Mariette' },
  { name: 'Carla Juri', role: 'Dr. Ana Stelline' },
  { name: 'Lennie James', role: 'Mister Cotton' },
];

const TitleDialog = ({
  film,
  open,
  onClose,
  onOpen,
  frame,
}: {
  film: Film;
  open: boolean;
  onClose: () => void;
  onOpen: (film: Film) => void;
  frame: HTMLElement;
}) => {
  const [loved, setLoved] = useState(false);
  const [seen, setSeen] = useState(false);
  const { tint } = useArtworkLights(film.backdrop);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      size="stage"
      edge={tint ?? undefined}
      label={film.title}
      container={frame}
      className="mx-detail"
    >
      <DialogContent>
        <div
          className="mx-tinted"
          style={
            tint === null
              ? undefined
              : {
                  backgroundImage: `linear-gradient(to bottom, ${tint} 0%, ${tint} 40%, transparent 100%)`,
                }
          }
        >
          <section className="mx-art-hero">
            <img src={film.backdrop} alt="" />
            <div className="mx-art-corner">
              <Button variant="glass" size="lg" icon={X} label="Close" onClick={onClose} />
            </div>
            <div className="mx-art-foot">
              <h2 className="mx-art-title">{film.title}</h2>
              <div className="mx-art-actions">
                <Button variant="primary" size="lg" icon={Play} progress={film.watched}>
                  {film.position === undefined ? 'Play' : `Resume from ${film.position}`}
                </Button>
                {film.position === undefined ? null : (
                  <Button variant="glass" size="lg" icon={RotateCcw} label="Play from the start" />
                )}
                <div className="mx-art-round" role="toolbar" aria-label="More to do with this">
                  <Button
                    variant="glass"
                    size="lg"
                    icon={loved ? HeartFill : Heart}
                    label={loved ? 'Remove from favourites' : 'Add to favourites'}
                    pressed={loved}
                    onClick={() => setLoved((x) => !x)}
                  />
                  <Button
                    variant="glass"
                    size="lg"
                    icon={CircleCheck}
                    label={seen ? 'Mark as unwatched' : 'Mark as watched'}
                    pressed={seen}
                    onClick={() => setSeen((x) => !x)}
                  />
                  <Button variant="glass" size="lg" icon={Share} label="Share" />
                  <Button variant="glass" size="lg" icon={SquarePlay} label="Play trailer" />
                  <Button variant="glass" size="lg" icon={MoreHorizontal} label="More">
                    <ButtonMenu>
                      <TitleMenu />
                    </ButtonMenu>
                  </Button>
                </div>
              </div>
            </div>
          </section>
          <div className="mx-detail-info">
            <div className="mx-detail-main">
              <div className="mx-detail-facts">
                <TitleMeta film={film} />
                <TitleBadges film={film} size="md" />
              </div>
              <p className="mx-detail-synopsis">{film.synopsis}</p>
              <TitleGenres film={film} />
            </div>
            <div className="mx-detail-side">
              <p>
                <span>Directed by </span>
                <PreviewCard
                  side="top"
                  align="start"
                  detail={
                    <div className="mx-person">
                      <b>{film.director}</b>
                      <span>
                        Canadian director of Arrival, Sicario and both parts of Dune. 4 of his films
                        are in your library.
                      </span>
                    </div>
                  }
                >
                  <Link href="#/screen-title" look="text">
                    {film.director}
                  </Link>
                </PreviewCard>
              </p>
              <p>
                <span>Cast: </span>
                <span>
                  {CAST.slice(0, 4)
                    .map((c) => c.name)
                    .join(', ')}
                </span>
              </p>
              <p>
                <span>Genres: </span>
                <span>{film.genres.join(', ')}</span>
              </p>
            </div>
          </div>
          <div className="mx-detail-shelves">
            <Section
              size="shelf"
              title="Cast"
              actions={
                <Link href="#/screen-title" look="muted">
                  Cast and crew
                </Link>
              }
            >
              <ScrollArea direction="horizontal" label="Cast" fade={32}>
                <ul className="mx-rail mx-cast" data-kind="person">
                  {CAST.map((c) => (
                    <li key={c.name}>
                      <Link look="bare" className="mx-person-tile" href="#/screen-title">
                        <Avatar name={c.name} size="xl" tooltip={false} />
                        <b>{c.name}</b>
                        <span>{c.role}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </Section>
            <Section size="shelf" title="More like this">
              <ScrollArea direction="horizontal" label="More like this" fade={32}>
                <div className="mx-rail" data-kind="poster">
                  {LIKE.map((f) => (
                    <PreviewCard
                      key={f.id}
                      media
                      side="top"
                      align="center"
                      detail={<TitlePreview film={f} />}
                    >
                      <PosterTile film={f} onOpen={onOpen} />
                    </PreviewCard>
                  ))}
                </div>
              </ScrollArea>
            </Section>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
TitleDialog.displayName = 'TitleDialog';

const ScreenTitlePage = () => {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [film, setFilm] = useState(() => filmOf('blade-runner-2049'));
  const [open, setOpen] = useState(true);
  const show = (next: Film) => {
    setFilm(next);
    setOpen(true);
  };
  return (
    <HomeScreen held frame={setFrame} onOpen={show}>
      {frame === null ? null : (
        <TitleDialog
          film={film}
          open={open}
          onClose={() => setOpen(false)}
          onOpen={show}
          frame={frame}
        />
      )}
    </HomeScreen>
  );
};
ScreenTitlePage.displayName = 'ScreenTitlePage';

export { ScreenTitlePage };
