import { useMayRequestMusic } from '@ValenceClient/requests/useMayRequestMusic';
import { sourceOfMix } from '@ValenceScreens/music/sourceOfMix';
import { fetchMix } from '@ValenceClient/music/fetchMixes';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { MusicTile } from '@ValenceScreens/components/MusicTile/MusicTile';
import { MixArtwork } from '@ValenceScreens/components/MixArtwork/MixArtwork';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { isPlayingFrom } from '@ValenceScreens/music/isPlayingFrom';
import type { MixShelfProps } from './MixShelf.types';
import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';
import { say } from '@ValenceI18n/say';

/**
 * Whether a mix holds songs the library does not have, as well as some it does.
 *
 * @param mix - The mix.
 * @returns Whether it reaches beyond the library.
 */
const reachesBeyond = (mix: MusicMixSummary): boolean =>
  mix.ownedCount !== undefined && mix.ownedCount > 0 && mix.ownedCount < mix.trackCount;

/**
 * A shelf of the mixes Valence made for this profile today, each opening its page or playing straight
 * away — or nothing at all where there are none yet. A mix holding songs the library does not have
 * says how many of them it does have, and its cover is marked so, so a glance tells it from one that
 * plays through.
 *
 * @param heading - What the mixes are.
 * @param about - One line saying what they are and why they are there.
 * @param reach - Whether the mixes keep to the library or reach beyond it.
 * @param mixes - The mixes.
 */
const MixShelf = ({ heading, about, reach, mixes }: MixShelfProps) => {
  const { open } = useMusicNavigation();
  const { state, player } = useMusicPlayer();
  const mayRequestMusic = useMayRequestMusic();

  if (mixes.length === 0) {
    return null;
  }

  return (
    <MusicShelf
      heading={heading}
      {...(about === undefined ? {} : { about })}
      {...(reach === undefined ? {} : { reach })}
      tiles={mixes.map((mix, at) => ({
        key: mix.id,
        tile: (
          <MusicTile
            title={mix.title}
            isTitleShown={false}
            detail={
              reachesBeyond(mix)
                ? say('screens.mixShelf.detailOwnedOfCount', {
                    detail: mix.detail,
                    owned: (mix.ownedCount ?? 0).toString(),
                    count: mix.trackCount.toString(),
                  })
                : mix.detail
            }
            artwork={
              <MixArtwork
                mix={mix}
                reachesBeyond={reachesBeyond(mix)}
                number={mixes.slice(0, at + 1).filter((one) => one.kind === 'daily').length}
              />
            }
            onOpen={() => {
              open({ kind: 'mix', id: mix.id });
            }}
            isPlaying={state.isPlaying && isPlayingFrom({ kind: 'mix', id: mix.id }, state)}
            {...(mix.ownedCount === 0 && mayRequestMusic
              ? {
                  onRequest: () => {
                    open({ kind: 'mix', id: mix.id, isRequestingMissing: true });
                  },
                }
              : {
                  onPlay: () => {
                    if (isPlayingFrom({ kind: 'mix', id: mix.id }, state)) {
                      player.toggle();

                      return;
                    }

                    void fetchMix(mix.id).then((read) => {
                      player.play(read.tracks, 0, { source: sourceOfMix(mix) });
                    });
                  },
                })}
          />
        ),
      }))}
    />
  );
};

MixShelf.displayName = 'MixShelf';

export { MixShelf };
