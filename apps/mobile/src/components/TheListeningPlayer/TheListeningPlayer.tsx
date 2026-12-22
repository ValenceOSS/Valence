import { useState } from 'react';
import { useThePhonesAudiobookPlayer } from '@ValenceMobile/hooks/useThePhonesAudiobookPlayer';
import {
  BookOpen,
  Gauge,
  ListOrdered,
  Moon,
  SkipBack,
  SkipForward,
} from '@keyline-icons/react-native';
import { Pause as PauseFilled, Play as PlayFilled } from '@keyline-icons/react-native/fill';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { ARemotePicture } from '@ValenceMobile/components/ARemotePicture/ARemotePicture';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { goToChapterBeside } from '@ValenceClient/books/goToChapterBeside';
import { LISTENING_CHOICES } from '@ValenceClient/books/LISTENING_CHOICES';
import { useChapterPlaying } from '@ValenceClient/books/useChapterPlaying';
import { ALitCircle } from '@ValenceMobile/components/ALitCircle/ALitCircle';
import { AirPlayButton } from '@ValenceMobile/components/AirPlayButton/AirPlayButton';
import { AMoodBackground } from '@ValenceMobile/components/AMoodBackground/AMoodBackground';
import { AVolumeSlider } from '@ValenceMobile/components/AVolumeSlider/AVolumeSlider';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { PLAYERS_APART } from '@ValenceMobile/audio/PLAYERS_APART';
import { playerColumns } from '@ValenceMobile/audio/playerColumns';
import { ARoundAction } from '@ValenceMobile/components/ARoundAction/ARoundAction';
import { ASkipBy } from '@ValenceMobile/components/TheListeningPlayer/components/ASkipBy/ASkipBy';
import { TheChapterList } from '@ValenceMobile/components/TheListeningPlayer/components/TheChapterList/TheChapterList';
import { useAudiobookCoverShape } from '@ValenceClient/books/useAudiobookCoverShape';
import { TheChoices } from '@ValenceMobile/components/TheListeningPlayer/components/TheChoices/TheChoices';
import { ThePlaceInTheChapter } from '@ValenceMobile/components/TheListeningPlayer/components/ThePlaceInTheChapter/ThePlaceInTheChapter';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheBook } from '@ValenceMobile/hooks/useTheBook';
import { usePictureLights } from '@ValenceMobile/hooks/usePictureLights';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { BESIDE_THE_ARROW } from '@ValenceMobile/audio/BESIDE_THE_ARROW';
import { useWhereTheClockIs } from '@ValenceMobile/hooks/useWhereTheClockIs';
import { CLOCK_ROW_HIGH } from '@ValenceMobile/platform/CLOCK_ROW_HIGH';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawsNatively } from '@ValenceMobile/platform/drawsNatively';
import type { ListeningPanel } from '@ValenceClient/books/listeningChoices';
import type { TheListeningPlayerProps } from './TheListeningPlayer.types';
import { say } from '@ValenceI18n/say';

const TITLE_ROOM = 90;

const BOOK_TALL = 3 / 2;

const BESIDE_SHARE = 0.42;

const BESIDE_IS_LARGER_BY = 1.25;

const styles = StyleSheet.create({
  art: { alignItems: 'center', borderRadius: 16, justifyContent: 'center', overflow: 'hidden' },
  beside: { flex: 1 },
  besideWithWays: { gap: 20 },
  column: { gap: 20 },
  controls: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  extras: { alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-around' },
  fills: { height: '100%', width: '100%' },
  floating: {
    alignSelf: 'center',
    borderRadius: 16,
    shadowColor: '#000000',
    shadowOffset: { height: 16, width: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 28,
  },
  foot: { gap: 14 },
  reach: { padding: 10 },
  said: { gap: 2 },
  sideBySide: { flexDirection: 'row', gap: PLAYERS_APART },
  split: { flex: 1 },
  besideTheTitle: { alignItems: 'center', flexDirection: 'row' },
  saidBeside: { flex: 1 },
  top: { flex: 1, gap: 20, justifyContent: 'center' },
  upright: { alignSelf: 'center', flex: 1 },
});

/**
 * The whole audiobook player, laid out as the music player is: the book's cover large, in the shape
 * its library gives its covers, the chapter playing, the book and who wrote it, and at the foot
 * where the chapter has got to and how long is left of the book, the buttons — the speed, fifteen
 * seconds back and thirty on, each a circling arrow with its seconds inside, play, a sleep timer —
 * the phone's own volume slider, and ways to go to the chapter before or the next, send it
 * elsewhere and see every chapter.
 *
 * It is lit in the colours of the cover, as the music player is. Held wide, as a tablet on its
 * side, every chapter is listed beside it, with the row of round buttons beneath the list rather
 * than the player so the cover has the room, and on a folding phone whose clock sits in the top row
 * the cover rises level with the way back; otherwise they are chosen from a sheet. On a screen too
 * short for the cover to stand large above the titles, as a folded Duo's, it stands beside them
 * instead.
 *
 * @param onBack - Told somebody is done with it.
 */
const TheListeningPlayer = ({ onBack }: TheListeningPlayerProps) => {
  const colours = useTheColours();
  const { width, height } = useWindowDimensions();
  const { player, state } = useTheBook();
  const bookPlayer = useThePhonesAudiobookPlayer();
  const at = useChapterPlaying(bookPlayer);
  const [topHigh, setTopHigh] = useState(0);
  const clockTakes = useWhereTheClockIs();
  const [panel, setPanel] = useState<ListeningPanel | null>(null);
  const { book } = state;
  const isTall = useAudiobookCoverShape(book === null ? [] : [book]) === 'poster';
  const cover = book?.hasCover === true ? onThisServer(bookCoverUrl(book.id)) : null;
  const lights = usePictureLights(
    book?.hasCover === true ? onThisServer(bookCoverUrl(book.id, 'small')) : null,
  );
  const edges = useSafeAreaInsets();
  const { isSideBySide, across } = playerColumns(width, height, edges.left + edges.right);
  const isBesideTheArrow = isSideBySide && clockTakes !== null;
  const room = Math.max(topHigh - TITLE_ROOM, 0);
  const widest = isBesideTheArrow ? across - BESIDE_THE_ARROW.clearOf * 2 : across;
  const stackedHigh = Math.min(room, isTall ? widest * BOOK_TALL : widest);
  const besideWide = across * BESIDE_SHARE;
  const besideHigh = Math.min(topHigh, isTall ? besideWide * BOOK_TALL : besideWide);
  const isBesideTheTitle = !isSideBySide && besideHigh > stackedHigh * BESIDE_IS_LARGER_BY;
  const coverHigh = isBesideTheTitle ? besideHigh : stackedHigh;
  const coverWide = isTall ? coverHigh / BOOK_TALL : coverHigh;

  if (book === null) {
    return (
      <Screen centres onBack={onBack} goesBackDown>
        <Words tone="muted" isCentred>
          {say('common.nothingIsPlaying')}
        </Words>
      </Screen>
    );
  }

  const chapter = state.chapters[at];
  const isSleeping = state.sleep.kind !== 'off';
  const isFaster = state.speed !== 1;

  const ways = (
    <View style={styles.extras}>
      <ARoundAction
        icon={SkipBack}
        says={say('common.chapterBefore')}
        onPress={() => {
          goToChapterBeside(player, -1);
        }}
      />

      {drawsNatively() ? (
        <ARoundAction drawn={<AirPlayButton isBare />} says={say('phone.theMusicPlayer.airPlay')} />
      ) : null}

      {isSideBySide ? null : (
        <ARoundAction
          icon={ListOrdered}
          says={say('common.chapters')}
          isChosen={panel === 'chapters'}
          isLit={panel === 'chapters'}
          onPress={() => {
            setPanel('chapters');
          }}
        />
      )}

      <ARoundAction
        icon={SkipForward}
        says={say('common.nextChapter')}
        onPress={() => {
          goToChapterBeside(player, 1);
        }}
      />
    </View>
  );

  return (
    <Screen
      onBack={onBack}
      goesBackDown
      risesBesideTheArrow={isBesideTheArrow}
      behind={<AMoodBackground palette={lights} />}
    >
      <View style={[styles.split, isSideBySide && styles.sideBySide]}>
        <View style={[styles.column, !isSideBySide && styles.upright, { width: across }]}>
          <View
            style={[styles.top, isBesideTheTitle && styles.besideTheTitle]}
            onLayout={({ nativeEvent }) => {
              setTopHigh(nativeEvent.layout.height);
            }}
          >
            {coverHigh === 0 ? null : (
              <View
                style={[
                  styles.floating,
                  { backgroundColor: colours.surfaceRaised, height: coverHigh, width: coverWide },
                ]}
              >
                <View style={[styles.art, { height: coverHigh, width: coverWide }]}>
                  {cover === null ? (
                    <Icon of={BookOpen} size={64} colour={colours.textMuted} />
                  ) : (
                    <ARemotePicture style={styles.fills} uri={cover} />
                  )}
                </View>
              </View>
            )}

            <View style={[styles.said, isBesideTheTitle && styles.saidBeside]}>
              <Words size="heading" lines={isBesideTheTitle ? 3 : 2}>
                {chapter?.title ?? book.title}
              </Words>
              <Words tone="muted" lines={isBesideTheTitle ? 2 : 1}>
                {book.authors === null || book.authors.length === 0
                  ? book.title
                  : `${book.title} · ${book.authors.join(', ')}`}
              </Words>
            </View>
          </View>

          <View style={styles.foot}>
            <ThePlaceInTheChapter title={chapter?.title ?? book.title} />

            <View style={styles.controls}>
              <Button
                tone="bare"
                label={say('phone.theListeningPlayer.speedSpeed', {
                  speed: state.speed.toString(),
                })}
                isChosen={isFaster}
                onPress={() => {
                  setPanel('speed');
                }}
              >
                <ALitCircle of={Gauge} size={20} isLit={isFaster} />
              </Button>

              <Button
                tone="bare"
                label={say('common.backBackSecondsSeconds', {
                  backSeconds: LISTENING_CHOICES.backSeconds.toString(),
                })}
                onPress={() => {
                  player.skip(-LISTENING_CHOICES.backSeconds);
                }}
              >
                <View style={styles.reach}>
                  <ASkipBy seconds={LISTENING_CHOICES.backSeconds} isBack />
                </View>
              </Button>

              <Button
                tone="bare"
                label={state.isPlaying ? say('common.pause') : say('common.play')}
                onPress={() => {
                  player.toggle();
                }}
              >
                <View style={styles.reach}>
                  <Icon
                    of={state.isPlaying ? PauseFilled : PlayFilled}
                    size={52}
                    colour={colours.text}
                  />
                </View>
              </Button>

              <Button
                tone="bare"
                label={say('common.onForwardSecondsSeconds', {
                  forwardSeconds: LISTENING_CHOICES.forwardSeconds.toString(),
                })}
                onPress={() => {
                  player.skip(LISTENING_CHOICES.forwardSeconds);
                }}
              >
                <View style={styles.reach}>
                  <ASkipBy seconds={LISTENING_CHOICES.forwardSeconds} isBack={false} />
                </View>
              </Button>

              <Button
                tone="bare"
                label={
                  isSleeping
                    ? say('phone.theListeningPlayer.sleepTimerOn2')
                    : say('common.sleepTimer')
                }
                isChosen={isSleeping}
                onPress={() => {
                  setPanel('sleep');
                }}
              >
                <ALitCircle of={Moon} size={20} isLit={isSleeping} />
              </Button>
            </View>

            <AVolumeSlider />

            {isSideBySide ? null : ways}

            {isFaster || isSleeping ? (
              <Words size="small" tone="muted" isCentred>
                {[
                  isFaster ? `${state.speed.toString()}×` : null,
                  state.sleep.kind === 'endOfChapter'
                    ? say('phone.theListeningPlayer.stopsAtTheEndOfThis')
                    : isSleeping
                      ? say('phone.theListeningPlayer.sleepTimerOn')
                      : null,
                ]
                  .filter((part) => part !== null)
                  .join(' · ')}
              </Words>
            ) : null}

            {state.problem === null ? null : <Words tone="danger">{state.problem}</Words>}
          </View>
        </View>

        {isSideBySide ? (
          <View
            style={[
              styles.beside,
              styles.besideWithWays,
              isBesideTheArrow && {
                paddingTop: CLOCK_ROW_HIGH + BESIDE_THE_ARROW.underTheClock,
              },
            ]}
          >
            <View style={styles.beside}>
              <TheChapterList />
            </View>
            {ways}
          </View>
        ) : null}
      </View>

      <TheChoices
        panel={panel}
        onClose={() => {
          setPanel(null);
        }}
      />
    </Screen>
  );
};

TheListeningPlayer.displayName = 'TheListeningPlayer';

export { TheListeningPlayer };
