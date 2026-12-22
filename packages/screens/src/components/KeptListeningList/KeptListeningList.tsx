import {
  Bin as BinIcon,
  Pause as PauseFilledIcon,
  Play as PlayFilledIcon,
} from '@keyline-icons/react/fill';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonGroup } from '@ValenceLabs/core/components/ButtonGroup/ButtonGroup';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { startListening } from '@ValenceClient/books/startListening';
import { theAudiobookPlayer } from '@ValenceClient/books/theAudiobookPlayer';
import { describeKeptListening } from '@ValenceClient/downloads/describeKeptListening';
import { sourceOfKeptMusic } from '@ValenceClient/downloads/sourceOfKeptMusic';
import { standingOfKeptListening } from '@ValenceClient/downloads/standingOfKeptListening';
import { theKeptListening } from '@ValenceClient/downloads/theKeptListening';
import { useKeptListening } from '@ValenceClient/downloads/useKeptListening';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import type { KeptListening } from '@ValenceContracts/schemas/KeptListening';
import { say } from '@ValenceI18n/say';

/**
 * The albums, playlists, liked songs and audiobooks this device keeps, each with how far it has
 * got, a way to play it, to pause or carry on fetching it, and to take it off. Nothing is drawn
 * where none is kept.
 */
const KeptListeningList = () => {
  const shelf = useKeptListening();
  const { player } = useMusicPlayer();

  if (shelf.here.length === 0) {
    return null;
  }

  const play = (kept: KeptListening) => {
    if (kept.kind === 'audiobook' && kept.book !== null) {
      void startListening({ book: kept.book, chapters: kept.chapters }, theAudiobookPlayer());

      return;
    }

    player.play(kept.tracks, 0, { source: sourceOfKeptMusic(kept) });
  };

  return (
    <Section inset title={say('common.musicAndAudiobooks')}>
      <List inset>
        {shelf.here.map((kept) => {
          const standing = standingOfKeptListening(
            shelf,
            kept,
            platformInUse().listeningFiles.canPlay,
          );
          const description = describeKeptListening(standing);

          return (
            <ListRow
              key={`${kept.kind}-${kept.id}`}
              inline
              title={kept.title}
              description={[
                kept.byline,
                description.says,
                standing.bytes > 0 ? formatBytes(standing.bytes) : null,
              ]
                .filter((part) => part !== null)
                .join(' · ')}
            >
              {standing.state === 'here' ? null : (
                <Progress
                  thin
                  value={standing.filesInAll === 0 ? 0 : standing.filesHere / standing.filesInAll}
                  max={1}
                  label={say('common.howFarTitleHasDownloaded', { title: kept.title })}
                  className="w-28"
                />
              )}

              <ButtonGroup label={kept.title}>
                {standing.filesHere === 0 ? null : (
                  <Button
                    size="sm"
                    label={say('common.playTitle', { title: kept.title })}
                    onClick={() => {
                      play(kept);
                    }}
                    icon={PlayFilledIcon}
                  />
                )}

                {description.next === 'remove' ? null : (
                  <Button
                    size="sm"
                    label={
                      description.next === 'pause'
                        ? say('common.pauseTitle', { title: kept.title })
                        : say('common.carryOnFetchingTitle', { title: kept.title })
                    }
                    onClick={() => {
                      void theKeptListening().pause(
                        kept.kind,
                        kept.id,
                        description.next === 'pause',
                      );
                    }}
                    icon={description.next === 'pause' ? PauseFilledIcon : PlayFilledIcon}
                  />
                )}

                <Button
                  variant="error"
                  size="sm"
                  label={say('common.removeTitleFromThisDevice', { title: kept.title })}
                  onClick={() => {
                    void theKeptListening().drop(kept.kind, kept.id);
                  }}
                  icon={BinIcon}
                />
              </ButtonGroup>
            </ListRow>
          );
        })}
      </List>
    </Section>
  );
};

KeptListeningList.displayName = 'KeptListeningList';

export { KeptListeningList };
