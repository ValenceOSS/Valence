import {
  CircleCheck,
  Heart,
  MoreHorizontal,
  RotateCcw,
  Share,
  SquarePlay,
  X,
} from '@keyline-icons/react';
import { Heart as HeartFill } from '@keyline-icons/react/fill';
import { useState } from 'react';
import { say } from '@ValenceI18n/say';
import { sayList } from '@ValenceI18n/sayList';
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
import { PlayButton } from '@ValenceLabs/screens/media/PlayButton';
import { PosterTile } from '@ValenceLabs/screens/media/PosterTile';
import type { TitleDialogProps } from '@ValenceLabs/screens/media/TitleDialog.types';
import { TitleBadges } from '@ValenceLabs/screens/media/TitleBadges';
import { TitleGenres } from '@ValenceLabs/screens/media/TitleGenres';
import { TitleMenu } from '@ValenceLabs/screens/media/TitleMenu';
import { TitleMeta } from '@ValenceLabs/screens/media/TitleMeta';
import { TitlePreview } from '@ValenceLabs/screens/media/TitlePreview';
import './media.css';

const TitleDialog = ({ film, like, cast, open, onClose, onOpen, frame }: TitleDialogProps) => {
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
              <Button
                variant="glass"
                size="lg"
                icon={X}
                label={say('common.close')}
                onClick={onClose}
              />
            </div>
            <div className="mx-art-foot">
              <h2 className="mx-art-title">{film.title}</h2>
              <div className="mx-art-actions">
                <PlayButton film={film} />
                {film.position === undefined ? null : (
                  <Button
                    variant="glass"
                    size="lg"
                    icon={RotateCcw}
                    label={say('tv.filmPage.playFromTheBeginning')}
                  />
                )}
                <div
                  className="mx-art-round"
                  role="toolbar"
                  aria-label={say('screens.askableDialog.moreToDoWithThis')}
                >
                  <Button
                    variant="glass"
                    size="lg"
                    icon={loved ? HeartFill : Heart}
                    label={
                      loved ? say('screens.bookDialog.stopKeeping') : say('screens.bookDialog.keep')
                    }
                    pressed={loved}
                    onClick={() => setLoved((was) => !was)}
                  />
                  <Button
                    variant="glass"
                    size="lg"
                    icon={CircleCheck}
                    label={seen ? say('common.markAsUnwatched') : say('common.markAsWatched')}
                    pressed={seen}
                    onClick={() => setSeen((was) => !was)}
                  />
                  <Button variant="glass" size="lg" icon={Share} label={say('common.share')} />
                  <Button
                    variant="glass"
                    size="lg"
                    icon={SquarePlay}
                    label={say('common.watchTheTrailer')}
                  />
                  <Button
                    variant="glass"
                    size="lg"
                    icon={MoreHorizontal}
                    label={say('common.more')}
                  >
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
                <span>{say('screens.adminArea.titleDetails.directedBy')}</span>
                <PreviewCard
                  side="top"
                  align="start"
                  detail={
                    <div className="mx-person">
                      <b>{film.director}</b>
                      {film.directorAbout === undefined ? null : <span>{film.directorAbout}</span>}
                    </div>
                  }
                >
                  <Link href={film.href} look="text">
                    {film.director}
                  </Link>
                </PreviewCard>
              </p>
              <p>
                <span data-label="">{say('common.cast')}</span>
                <span>{sayList(cast.slice(0, 4).map((c) => c.name))}</span>
              </p>
              <p>
                <span data-label="">{say('common.genres')}</span>
                <span>{sayList(film.genres)}</span>
              </p>
            </div>
          </div>
          <div className="mx-detail-shelves">
            <Section
              size="shelf"
              title={say('common.cast')}
              actions={
                <Link href={film.href} look="muted">
                  {say('labsScreens.castAndCrew')}
                </Link>
              }
            >
              <ScrollArea direction="horizontal" label={say('common.cast')} fade={32}>
                <ul className="mx-rail mx-cast" data-kind="person">
                  {cast.map((c) => (
                    <li key={c.name}>
                      <Link look="bare" className="mx-person-tile" href={c.href}>
                        <Avatar name={c.name} size="xl" tooltip={false} />
                        <b>{c.name}</b>
                        <span>{c.role}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </Section>
            <Section size="shelf" title={say('common.moreLikeThis')}>
              <ScrollArea direction="horizontal" label={say('common.moreLikeThis')} fade={32}>
                <div className="mx-rail" data-kind="poster">
                  {like.map((f) => (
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

export { TitleDialog };
