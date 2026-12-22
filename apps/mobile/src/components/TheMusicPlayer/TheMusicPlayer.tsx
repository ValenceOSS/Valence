import {
  LaptopSmartphone,
  Heart,
  ListMusic,
  Mic,
  MoreHorizontal,
  MusicNote,
  Repeat,
  Repeat1,
  Users,
} from '@keyline-icons/react-native';
import {
  Heart as HeartFilled,
  Pause as PauseFilled,
  Play as PlayFilled,
  SkipBack as SkipBackFilled,
  SkipForward as SkipForwardFilled,
} from '@keyline-icons/react-native/fill';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Animated, PanResponder, StyleSheet, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ARemotePicture } from '@ValenceMobile/components/ARemotePicture/ARemotePicture';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { howTheFileSounds } from '@ValenceClient/music/howTheFileSounds';
import { useWhatIsPlaying } from '@ValenceClient/music/useWhatIsPlaying';
import { useFavourites } from '@ValenceClient/library/useFavourites';
import { useWatchingProfile } from '@ValenceClient/profiles/useWatchingProfile';
import { useListeningParty } from '@ValenceClient/party/listeningParty';
import { listenerControls } from '@ValenceClient/party/listenerControls';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { AQualitySheet } from '@ValenceMobile/components/AQualitySheet/AQualitySheet';
import { describeAudioQuality } from '@ValenceClient/music/describeAudioQuality';
import { APartyPanel } from '@ValenceMobile/components/APartyPanel/APartyPanel';
import { ALitCircle } from '@ValenceMobile/components/ALitCircle/ALitCircle';
import { ADevicesSheet } from '@ValenceMobile/components/ADevicesSheet/ADevicesSheet';
import { AirPlayButton } from '@ValenceMobile/components/AirPlayButton/AirPlayButton';
import { AMoodBackground } from '@ValenceMobile/components/AMoodBackground/AMoodBackground';
import { AVolumeSlider } from '@ValenceMobile/components/AVolumeSlider/AVolumeSlider';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { PLAYERS_APART } from '@ValenceMobile/audio/PLAYERS_APART';
import { playerColumns } from '@ValenceMobile/audio/playerColumns';
import { TheLyrics } from '@ValenceMobile/components/TheMusicPlayer/components/TheLyrics/TheLyrics';
import { TheEpisodePlayer } from '@ValenceMobile/components/TheMusicPlayer/components/TheEpisodePlayer/TheEpisodePlayer';
import { ThePlaceInTheSong } from '@ValenceMobile/components/TheMusicPlayer/components/ThePlaceInTheSong/ThePlaceInTheSong';
import { TheUpNext } from '@ValenceMobile/components/TheMusicPlayer/components/TheUpNext/TheUpNext';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useIsShortScreen } from '@ValenceMobile/hooks/useIsShortScreen';
import { useTheMusic } from '@ValenceMobile/hooks/useTheMusic';
import { usePictureLights } from '@ValenceMobile/hooks/usePictureLights';
import { usePictureTint } from '@ValenceMobile/hooks/usePictureTint';
import { ARoundAction } from '@ValenceMobile/components/ARoundAction/ARoundAction';
import { ASplitButton } from '@ValenceMobile/components/ASplitButton/ASplitButton';
import { ATintedGround } from '@ValenceMobile/components/ATintedGround/ATintedGround';
import { trackMenuItems } from '@ValenceMobile/music/trackMenuItems';
import { usePrefersStillness } from '@ValenceNative/motion/usePrefersStillness';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { SPRINGS } from '@ValenceMobile/theme/SPRINGS';
import { EASINGS } from '@ValenceMobile/theme/EASINGS';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { withAlpha } from '@ValenceCore/functions/withAlpha';
import { shuffleModeOf } from '@ValenceClient/music/shuffleModeOf';
import { AShuffleMark } from '@ValenceMobile/components/AShuffleMark/AShuffleMark';
import { useWhereTheClockIs } from '@ValenceMobile/hooks/useWhereTheClockIs';
import { CLOCK_ROW_HIGH } from '@ValenceMobile/platform/CLOCK_ROW_HIGH';
import { BESIDE_THE_ARROW } from '@ValenceMobile/audio/BESIDE_THE_ARROW';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawsNatively } from '@ValenceMobile/platform/drawsNatively';
import type { TheMusicPlayerProps } from './TheMusicPlayer.types';
import { say } from '@ValenceI18n/say';

const SHUFFLE_LABELS = {
  off: say('common.shuffle'),
  on: say('common.smartShuffle'),
  smart: say('common.stopShuffling'),
} as const;

const RESTING = 0.95;

const SMALL = 64;

const SHADOW_ROOM = 32;

const TITLE_ROOM = 64;

const SWITCH_SHIFT = 32;

const TURNS_PAST = 0.25;

const TURNS_FASTER_THAN = 0.5;

const TURNS_IN_MS = 220;

const HELD_BACK = 0.25;

const BREATHES = { ...SPRINGS.heavy, useNativeDriver: true } as const;

const FOLDS = { ...SPRINGS.liquid, overshootClamping: true, useNativeDriver: true } as const;

const NEIGHBOURS_WAIT = 0.02;

const HEAD_GAP = 20;

const NAME_GAP = 12;

const styles = StyleSheet.create({
  art: {
    alignItems: 'center',
    borderRadius: 16,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  badge: { borderRadius: 6, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2 },
  beside: { flex: 1 },
  besideWithWays: { gap: 20 },
  column: { gap: 20 },
  upright: { alignSelf: 'center', flex: 1 },
  split: { flex: 1 },
  sideBySide: { flexDirection: 'row', gap: PLAYERS_APART },
  controls: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  cover: { left: 0, position: 'absolute', top: 0, transformOrigin: 'top left' },
  floating: {
    borderRadius: 16,
    shadowColor: '#000000',
    shadowOffset: { height: 16, width: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 28,
  },
  extras: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-around' },
  fills: { height: '100%', width: '100%' },
  foot: { gap: 14 },
  head: { alignItems: 'center', flexDirection: 'row', gap: NAME_GAP },
  reach: { padding: 10 },
  said: { flex: 1, gap: 2 },
  top: { flex: 1, gap: HEAD_GAP },
  clips: { left: 0, overflow: 'hidden', position: 'absolute' },
  whole: { flex: 1 },
});

/**
 * The whole music player, laid out as Apple Music's is: the album's cover large, which opens the
 * album, the song and who it is by, and at the foot where the song has got to, the buttons, the
 * phone's own volume slider, and ways to send it elsewhere, read the words or see what comes next.
 *
 * It is lit in the colours of the cover, as the web's music is, and the cover floats: settled back
 * a little while the song is paused, and forward again when it plays. A lossless file says so, and
 * pressing that says exactly what the file is. Going on to the next song slides the cover away to
 * the left and the next one in from the right; going back slides them the other way.
 * The covers either side wait just off the screen, so swiping the cover pages to the song before
 * or after it the way a carousel does: the cover follows the finger, the next one slides in with
 * it, and letting go far enough or fast enough finishes the turn and plays that song. Nothing is
 * redrawn when it lands, since the cover that slid in is the one that stays.
 *
 * Asking for the words or for what comes next folds the cover away into the corner beside the
 * song's name, and the words or the queue take its place until they are asked away again. The
 * song's name rises with the cover as it folds, and drops back as it unfolds, moved by the same
 * spring on the phone's own thread so the two keep together.
 *
 * A screen held wide, as a tablet's on its side, has room for both, so the player keeps to a column
 * of its own and the words — or what comes next, for a song with no words — stand beside it from
 * the start, the two buttons choosing between them, with the row of round buttons beneath the words
 * rather than the player so the cover has the room. On a folding phone whose clock sits in the top
 * row, the cover rises level with the way back, clear of it to its right, while the words or the
 * queue start beneath the clock. Held upright, the player keeps to the middle rather than
 * stretching edge to edge. Going from one to the other slides the one leaving away towards its
 * button and brings the other in from the side of its own, fading between them — only fading, for
 * somebody who has asked for less movement.
 *
 * On a screen as short as a folded Duo's, the words or the queue take the foot too, all but the row
 * of buttons that brought them, so that more than a line or two of them shows. A song with no words
 * to show greys the words' button out, as Apple Music's does, unless they are already out, so they
 * can still be put away.
 *
 * In somebody else's listening party the song and where it has got to are the host's: skipping,
 * shuffling and repeating are put away, and pausing and moving through the song are handed to them
 * unless they have let everybody. The party is opened from beside the other ways to send the music
 * elsewhere, to start one around the song playing, see who is listening, or leave.
 *
 * @param onArtist - Told to open an artist.
 * @param onAlbum - Told to open an album.
 * @param onBack - Told somebody is done with it.
 * @param watchParty - The party this phone holds, through which a listening party is had.
 */
const TheMusicPlayer = ({ onArtist, onAlbum, onBack, watchParty }: TheMusicPlayerProps) => {
  const colours = useTheColours();
  const { width, height } = useWindowDimensions();
  const isShort = useIsShortScreen();
  const clockTakes = useWhereTheClockIs();
  const { player, state } = useTheMusic();
  const whatIsPlaying = useWhatIsPlaying(state);
  const isPlaying = whatIsPlaying?.isPlaying ?? state.isPlaying;
  const [isChoosingDevice, setIsChoosingDevice] = useState(false);
  const [isPartying, setIsPartying] = useState(false);
  const [isChoosingQuality, setIsChoosingQuality] = useState(false);
  const listening = useListeningParty();
  const controls = listenerControls(
    listening,
    { isPlaying, positionSeconds: state.positionSeconds },
    player,
  );
  const { isFollowing } = controls;
  const everyone = useQuery({
    ...sessionQueries.everyone(),
    enabled: (watchParty?.party ?? null) !== null,
  });
  const household = useMemo(
    () => (everyone.data ?? []).map((person) => ({ id: person.id, name: person.name })),
    [everyone.data],
  );
  const favourites = useFavourites(useWatchingProfile());
  const [beside, setBeside] = useState<'nothing' | 'queue' | 'lyrics'>('nothing');
  const [topHigh, setTopHigh] = useState(0);
  const isStill = usePrefersStillness();
  const track = state.current;
  const edges = useSafeAreaInsets();
  const { isSideBySide, across } = playerColumns(width, height, edges.left + edges.right);
  const isBesideTheArrow = isSideBySide && clockTakes !== null;
  const travel = isSideBySide ? across / RESTING : width;
  const words = useQuery({
    ...musicQueries.lyrics(track?.id ?? ''),
    enabled: track?.hasLyrics === true,
  });
  const hasWords =
    track?.hasLyrics === true && (words.isPending || (words.data?.lines.length ?? 0) > 0);
  const opened = !isSideBySide || beside !== 'nothing' ? beside : hasWords ? 'lyrics' : 'queue';
  const side = Math.max(
    Math.min(
      isBesideTheArrow
        ? across - BESIDE_THE_ARROW.clearOf * 2
        : isSideBySide
          ? across - SHADOW_ROOM * 2
          : across,
      topHigh - TITLE_ROOM,
    ),
    SMALL,
  );
  const cover =
    track === null || !track.album.hasArtwork
      ? null
      : onThisServer(albumArtworkUrl(track.album.id));
  const coverToRead =
    track === null || !track.album.hasArtwork
      ? null
      : onThisServer(albumArtworkUrl(track.album.id, 'small'));
  const lights = usePictureLights(coverToRead);
  const tint = usePictureTint(coverToRead);
  const cache = useQueryClient();
  const playlists = useQuery(musicQueries.playlists()).data;
  const mine = (playlists ?? []).filter((playlist) => playlist.isMine && !playlist.isSmart);
  const [breathing] = useState(() => new Animated.Value(isPlaying ? 1 : RESTING));
  const [folding] = useState(() => new Animated.Value(0));
  const [swapping] = useState(() => new Animated.Value(1));
  const at = state.queue?.at ?? 0;
  const [shown, setShown] = useState({ id: track?.id ?? null, cover });
  const [leaving, setLeaving] = useState<{ id: string; cover: string | null } | null>(null);
  const leavingId = leaving?.id ?? null;
  const isFolded = !isSideBySide && beside !== 'nothing';
  const isOnlyTheButtons = isFolded && isShort;
  const [besideShown, setBesideShown] = useState(opened);
  const [besideLeaving, setBesideLeaving] = useState<'queue' | 'lyrics' | null>(null);
  const [switching] = useState(() => new Animated.Value(1));
  const [position] = useState(() => new Animated.Value(at));
  const [lastAt] = useState(() => new Map<'at', number>([['at', at]]));
  const queue = state.queue;

  /**
   * The song a step away in the order it plays, going round where the queue repeats, and the place
   * it holds, so its cover can wait beside this one to be swiped in.
   *
   * @param step - One on, or one back.
   * @returns Where it is and its cover, or nothing where there is no song that way.
   */
  const songAt = (step: 1 | -1) => {
    if (queue === null) {
      return null;
    }

    const length = queue.order.length;
    const place = queue.at + step;
    const isRound = place < 0 || place >= length;

    if (isRound && (queue.repeat !== 'all' || length < 2)) {
      return null;
    }

    const found = queue.tracks[queue.order[(place + length) % length] ?? -1];

    return found === undefined
      ? null
      : {
          place: (place + length) % length,
          cover: found.album.hasArtwork ? onThisServer(albumArtworkUrl(found.album.id)) : null,
        };
  };
  const before = songAt(-1);
  const after = songAt(1);
  const [latest] = useState(
    () =>
      new Map<
        'now',
        {
          at: number;
          page: number;
          hasBefore: boolean;
          hasAfter: boolean;
          turn: (towards: 1 | -1) => void;
        }
      >(),
  );

  useEffect(() => {
    latest.set('now', {
      at,
      page: travel * (isPlaying ? 1 : RESTING),
      hasBefore: before !== null && !isFollowing,
      hasAfter: after !== null && !isFollowing,
      turn: (towards) => {
        const now = player.read().queue;

        if (towards === 1) {
          player.next();
        } else if (now !== null && now.at > 0) {
          player.jumpTo(now.at - 1);
        } else {
          player.previous();
        }
      },
    });
  });

  const [turning] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gesture) =>
        Math.abs(gesture.dx) > 10 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 2,
      onPanResponderMove: (_, gesture) => {
        const now = latest.get('now');

        if (now === undefined) {
          return;
        }

        const canGo = gesture.dx < 0 ? now.hasAfter : now.hasBefore;

        position.setValue(now.at - (canGo ? gesture.dx : gesture.dx * HELD_BACK) / now.page);
      },
      onPanResponderRelease: (_, gesture) => {
        const now = latest.get('now');
        const towards = (gesture.dx === 0 ? gesture.vx : gesture.dx) < 0 ? 1 : -1;
        const canGo = towards === 1 ? now?.hasAfter === true : now?.hasBefore === true;
        const isTurning =
          now !== undefined &&
          canGo &&
          (Math.abs(gesture.dx) > now.page * TURNS_PAST ||
            Math.abs(gesture.vx) > TURNS_FASTER_THAN);

        if (!isTurning) {
          Animated.spring(position, {
            ...SPRINGS.liquid,
            velocity: now === undefined ? 0 : (-gesture.vx * 1000) / now.page,
            toValue: now?.at ?? 0,
            useNativeDriver: true,
          }).start();

          return;
        }

        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Animated.timing(position, {
          toValue: now.at + towards,
          duration: TURNS_IN_MS,
          easing: EASINGS.outCubic,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished) {
            now.turn(towards);
          }
        });
      },
      onPanResponderTerminate: () => {
        Animated.spring(position, {
          ...SPRINGS.liquid,
          toValue: latest.get('now')?.at ?? 0,
          useNativeDriver: true,
        }).start();
      },
    }),
  );
  const shift = isStill ? 0 : SWITCH_SHIFT * (besideShown === 'queue' ? 1 : -1);
  const besideComesIn = useMemo(
    () =>
      folding.interpolate({
        inputRange: [0.4, 1],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      }),
    [folding],
  );
  const switchedAway = useMemo(
    () => switching.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    [switching],
  );
  const switchLeaves = useMemo(
    () => switching.interpolate({ inputRange: [0, 1], outputRange: [0, -shift] }),
    [switching, shift],
  );
  const switchArrives = useMemo(
    () => switching.interpolate({ inputRange: [0, 1], outputRange: [shift, 0] }),
    [switching, shift],
  );
  const coverAcross = useMemo(
    () => folding.interpolate({ inputRange: [0, 1], outputRange: [(across - side) / 2, 0] }),
    [folding, across, side],
  );
  const slides = useMemo(() => {
    const placed = (index: number) => Animated.multiply(Animated.subtract(index, position), travel);

    return { before: placed(at - 1), current: placed(at), after: placed(at + 1) };
  }, [position, travel, at]);
  const coverScale = useMemo(
    () => folding.interpolate({ inputRange: [0, 1], outputRange: [1, SMALL / side] }),
    [folding, side],
  );
  const neighboursShow = useMemo(
    () =>
      folding.interpolate({
        inputRange: [0, NEIGHBOURS_WAIT],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      }),
    [folding],
  );
  const headRises = useMemo(
    () =>
      folding.interpolate({
        inputRange: [0, 1],
        outputRange: isFolded ? [side + HEAD_GAP, 0] : [0, -(side + HEAD_GAP)],
      }),
    [folding, isFolded, side],
  );
  const nameMoves = useMemo(
    () =>
      folding.interpolate({
        inputRange: [0, 1],
        outputRange: isFolded ? [-(SMALL + NAME_GAP), 0] : [0, SMALL + NAME_GAP],
      }),
    [folding, isFolded],
  );
  const swappedAway = useMemo(
    () => swapping.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    [swapping],
  );
  const { seek } = controls;

  if (besideShown !== opened) {
    if (besideShown !== 'nothing' && opened !== 'nothing') {
      setBesideLeaving(besideShown);
    }

    setBesideShown(opened);
  }

  if (track !== null && shown.id !== track.id) {
    if (shown.id !== null) {
      setLeaving({ id: shown.id, cover: shown.cover });
    }

    setShown({ id: track.id, cover });
  }

  useLayoutEffect(() => {
    const was = lastAt.get('at') ?? at;

    lastAt.set('at', at);

    if (Math.abs(at - was) === 1 && !isStill && !isFolded) {
      Animated.spring(position, { ...FOLDS, toValue: at }).start();
    } else {
      position.setValue(at);
    }
  }, [at, isFolded, isStill, lastAt, position]);

  useLayoutEffect(() => {
    if (leavingId === null) {
      return;
    }

    if (isStill) {
      setLeaving(null);

      return;
    }

    swapping.setValue(0);
    Animated.spring(swapping, { ...FOLDS, toValue: 1 }).start(({ finished }) => {
      if (finished) {
        setLeaving((was) => (was?.id === leavingId ? null : was));
      }
    });
  }, [leavingId, isStill, swapping]);

  useLayoutEffect(() => {
    if (besideLeaving === null) {
      return;
    }

    switching.setValue(0);
    Animated.spring(switching, { ...FOLDS, toValue: 1 }).start(({ finished }) => {
      if (finished) {
        setBesideLeaving((was) => (was === besideLeaving ? null : was));
      }
    });
  }, [besideLeaving, switching]);

  useEffect(() => {
    const toValue = isPlaying ? 1 : RESTING;

    if (isStill) {
      breathing.setValue(toValue);

      return;
    }

    Animated.spring(breathing, { ...BREATHES, toValue }).start();
  }, [isPlaying, isStill, breathing]);

  useEffect(() => {
    const toValue = isFolded ? 1 : 0;

    if (isStill) {
      folding.setValue(toValue);

      return;
    }

    Animated.spring(folding, { ...FOLDS, toValue }).start();
  }, [isFolded, isStill, folding]);

  if (track === null && whatIsPlaying !== null) {
    return <TheEpisodePlayer shown={whatIsPlaying} onBack={onBack} />;
  }

  if (track === null) {
    return (
      <Screen centres onBack={onBack} goesBackDown>
        <Words tone="muted" isCentred>
          {say('common.nothingIsPlaying')}
        </Words>
      </Screen>
    );
  }

  const isLiked = favourites.isKept(track.id);
  const repeat = state.queue?.repeat ?? 'off';
  const shuffling = shuffleModeOf(state.queue);
  const sounds = howTheFileSounds(track, (state.playingQuality ?? state.quality) === 'lossless');
  const firstArtist = track.artists[0];

  /**
   * Draws a cover, or a note where there is none.
   *
   * @param of - The cover's address.
   * @returns It.
   */
  const drawCover = (of: string | null) => (
    <View
      style={[
        styles.floating,
        { backgroundColor: colours.surfaceRaised, height: side, width: side },
      ]}
    >
      <View style={[styles.art, { height: side, width: side }]}>
        {of === null ? (
          <Icon of={MusicNote} size={80} colour={colours.textMuted} />
        ) : (
          <ARemotePicture style={styles.fills} uri={of} />
        )}
      </View>
    </View>
  );

  const liking = (
    <ASplitButton
      parts={[
        {
          icon: isLiked ? HeartFilled : Heart,
          label: isLiked ? say('common.removeFromLikedSongs') : say('common.like'),
          isChosen: isLiked,
          onPress: () => {
            favourites.toggle(track.id);
          },
        },
        {
          icon: MoreHorizontal,
          label: say('common.moreForTitle', { title: track.title }),
          menu: {
            title: track.title,
            items: trackMenuItems({
              track,
              player,
              isLiked,
              onLike: () => {
                favourites.toggle(track.id);
              },
              onAlbum,
              onArtist,
              playlists: mine,
              onPlaylistsChanged: () => {
                void cache.invalidateQueries({ queryKey: musicQueries.key });
              },
            }),
          },
        },
      ]}
    />
  );

  const besidePanels = (
    <>
      {[...(besideLeaving === null ? [] : [besideLeaving]), besideShown].map((which) => {
        const isLeaving = which === besideLeaving;

        return (
          <Animated.View
            key={which}
            pointerEvents={isLeaving ? 'none' : 'auto'}
            style={[
              isLeaving ? StyleSheet.absoluteFill : styles.beside,
              {
                opacity: isLeaving ? switchedAway : switching,
                transform: [{ translateX: isLeaving ? switchLeaves : switchArrives }],
              },
            ]}
          >
            {which === 'queue' ? <TheUpNext /> : <TheLyrics trackId={track.id} onSeek={seek} />}
          </Animated.View>
        );
      })}
    </>
  );

  const naming = (
    <Animated.View style={[styles.said, { transform: [{ translateX: nameMoves }] }]}>
      <Words size="heading" lines={isFolded ? 1 : 2}>
        {track.title}
      </Words>
      <Button
        tone="bare"
        label={
          firstArtist === undefined
            ? say('common.goToArtist')
            : say('common.openName', { name: firstArtist.name })
        }
        onPress={() => {
          if (firstArtist !== undefined) {
            onArtist(firstArtist.id);
          }
        }}
      >
        <Words tone="muted" lines={1}>
          {track.artists.map((artist) => artist.name).join(', ')}
        </Words>
      </Button>
    </Animated.View>
  );

  const ways = (
    <View style={styles.extras}>
      <ARoundAction
        icon={Mic}
        says={say('common.lyrics')}
        isChosen={opened === 'lyrics'}
        isLit={opened === 'lyrics'}
        isDisabled={!hasWords && opened !== 'lyrics'}
        onPress={() => {
          setBeside((was) => (isSideBySide || was !== 'lyrics' ? 'lyrics' : 'nothing'));
        }}
      />

      {drawsNatively() ? (
        <ARoundAction drawn={<AirPlayButton isBare />} says={say('phone.theMusicPlayer.airPlay')} />
      ) : null}

      <ARoundAction
        icon={LaptopSmartphone}
        says={say('common.devices')}
        isChosen={state.remote !== null}
        isLit={state.remote !== null}
        onPress={() => {
          setIsChoosingDevice(true);
        }}
      />

      {watchParty === undefined ? null : (
        <ARoundAction
          icon={Users}
          says={say('phone.theMusicPlayer.party')}
          isChosen={listening !== null}
          isLit={listening !== null}
          onPress={() => {
            setIsPartying(true);
          }}
        />
      )}

      <ARoundAction
        icon={ListMusic}
        says={say('common.queue')}
        isChosen={opened === 'queue'}
        isLit={opened === 'queue'}
        onPress={() => {
          setBeside((was) => (isSideBySide || was !== 'queue' ? 'queue' : 'nothing'));
        }}
      />
    </View>
  );

  return (
    <View style={styles.whole}>
      <Screen
        onBack={onBack}
        goesBackDown
        risesBesideTheArrow={isBesideTheArrow}
        behind={
          tint === null ? <AMoodBackground palette={lights} /> : <ATintedGround tint={tint} />
        }
      >
        <View style={[styles.split, isSideBySide && styles.sideBySide]}>
          <View style={[styles.column, !isSideBySide && styles.upright, { width: across }]}>
            <View
              style={styles.top}
              onLayout={({ nativeEvent }) => {
                if (!isFolded || topHigh === 0) {
                  setTopHigh(nativeEvent.layout.height);
                }
              }}
            >
              {isFolded ? null : (
                <View {...turning.panHandlers}>
                  <Button
                    tone="bare"
                    label={say('common.openTitle', { title: track.album.title })}
                    onPress={() => {
                      onAlbum(track.album.id);
                    }}
                  >
                    <View style={{ height: side }} />
                  </Button>
                </View>
              )}
              <Animated.View style={[styles.head, { transform: [{ translateY: headRises }] }]}>
                {isFolded ? (
                  <Button
                    tone="bare"
                    label={say('phone.theMusicPlayer.showTheCover')}
                    onPress={() => {
                      setBeside('nothing');
                    }}
                  >
                    <View style={{ height: SMALL, width: SMALL }} />
                  </Button>
                ) : null}
                {naming}
                {liking}
              </Animated.View>
              {isFolded ? (
                <Animated.View style={[styles.beside, { opacity: besideComesIn }]}>
                  {besidePanels}
                </Animated.View>
              ) : null}

              {topHigh === 0 ? null : (
                <View
                  pointerEvents="none"
                  style={
                    isSideBySide
                      ? [
                          styles.clips,
                          { height: side + SHADOW_ROOM * 2, top: -SHADOW_ROOM, width: across },
                        ]
                      : StyleSheet.absoluteFill
                  }
                >
                  <Animated.View
                    style={[
                      styles.cover,
                      {
                        top: isSideBySide ? SHADOW_ROOM : 0,
                        transform: [{ translateX: coverAcross }, { scale: coverScale }],
                      },
                    ]}
                  >
                    <Animated.View style={{ transform: [{ scale: breathing }] }}>
                      {leaving === null || !isFolded ? null : (
                        <Animated.View
                          key="leaving"
                          style={[StyleSheet.absoluteFill, { opacity: swappedAway }]}
                        >
                          {drawCover(leaving.cover)}
                        </Animated.View>
                      )}
                      {before === null ? null : (
                        <Animated.View
                          key={`at-${before.place.toString()}`}
                          style={[
                            StyleSheet.absoluteFill,
                            { opacity: neighboursShow, transform: [{ translateX: slides.before }] },
                          ]}
                        >
                          {drawCover(before.cover)}
                        </Animated.View>
                      )}
                      <Animated.View
                        key={`at-${at.toString()}`}
                        style={
                          isFolded
                            ? { opacity: swapping }
                            : { transform: [{ translateX: slides.current }] }
                        }
                      >
                        {drawCover(cover)}
                      </Animated.View>
                      {after === null ? null : (
                        <Animated.View
                          key={`at-${after.place.toString()}`}
                          style={[
                            StyleSheet.absoluteFill,
                            { opacity: neighboursShow, transform: [{ translateX: slides.after }] },
                          ]}
                        >
                          {drawCover(after.cover)}
                        </Animated.View>
                      )}
                    </Animated.View>
                  </Animated.View>
                </View>
              )}
            </View>

            <View style={styles.foot}>
              {isOnlyTheButtons ? null : (
                <>
                  <ThePlaceInTheSong title={track.title} onSeek={seek} isFixed={!controls.maySeek}>
                    <Button
                      tone="bare"
                      label={say('common.quality')}
                      isDisabled={state.remote !== null}
                      onPress={() => {
                        setIsChoosingQuality(true);
                      }}
                    >
                      <View style={[styles.badge, { borderColor: withAlpha(colours.text, 0.35) }]}>
                        <Words size="small" tone="muted">
                          {state.remote === null
                            ? (sounds ??
                              describeAudioQuality(state.playingQuality ?? state.quality, track)
                                .label)
                            : describeAudioQuality(whatIsPlaying?.quality ?? state.quality, track)
                                .label}
                        </Words>
                      </View>
                    </Button>
                  </ThePlaceInTheSong>

                  <View style={styles.controls}>
                    <Button
                      tone="bare"
                      label={SHUFFLE_LABELS[shuffling]}
                      isChosen={shuffling !== 'off'}
                      isDisabled={isFollowing}
                      onPress={() => player.cycleShuffle()}
                    >
                      <AShuffleMark mode={shuffling} size={20} />
                    </Button>

                    <Button
                      tone="bare"
                      label={say('common.previous')}
                      isDisabled={isFollowing}
                      onPress={() => player.previous()}
                    >
                      <View style={styles.reach}>
                        <Icon of={SkipBackFilled} size={32} colour={colours.text} />
                      </View>
                    </Button>

                    <Button
                      tone="bare"
                      label={isPlaying ? say('common.pause') : say('common.play')}
                      isDisabled={!controls.mayPlayPause}
                      onPress={controls.playPause}
                    >
                      <View style={styles.reach}>
                        <Icon
                          of={isPlaying ? PauseFilled : PlayFilled}
                          size={52}
                          colour={colours.text}
                        />
                      </View>
                    </Button>

                    <Button
                      tone="bare"
                      label={say('common.next')}
                      isDisabled={isFollowing}
                      onPress={() => player.next()}
                    >
                      <View style={styles.reach}>
                        <Icon of={SkipForwardFilled} size={32} colour={colours.text} />
                      </View>
                    </Button>

                    <Button
                      tone="bare"
                      label={
                        repeat === 'off'
                          ? say('common.repeatEverything')
                          : repeat === 'all'
                            ? say('common.repeatThisSong')
                            : say('common.stopRepeating')
                      }
                      isChosen={repeat !== 'off'}
                      isDisabled={isFollowing}
                      onPress={() => player.cycleRepeat()}
                    >
                      <ALitCircle
                        of={repeat === 'one' ? Repeat1 : Repeat}
                        size={20}
                        isLit={repeat !== 'off'}
                      />
                    </Button>
                  </View>

                  <AVolumeSlider />
                </>
              )}

              {isSideBySide ? null : ways}

              {state.remote === null ? null : (
                <Words size="small" tone="muted" isCentred>
                  {say('common.playingOnLabel', { label: state.remote.label })}
                </Words>
              )}

              {state.problem === null ? null : <Words tone="danger">{state.problem}</Words>}

              <ADevicesSheet
                isOpen={isChoosingDevice}
                onClose={() => {
                  setIsChoosingDevice(false);
                }}
              />
            </View>
          </View>
          {isSideBySide ? (
            <View
              style={[
                styles.beside,
                styles.besideWithWays,
                isBesideTheArrow && { paddingTop: CLOCK_ROW_HIGH + BESIDE_THE_ARROW.underTheClock },
              ]}
            >
              <View style={styles.beside}>{besidePanels}</View>
              {ways}
            </View>
          ) : null}
        </View>
      </Screen>

      <AQualitySheet
        isOpen={isChoosingQuality}
        onClose={() => {
          setIsChoosingQuality(false);
        }}
      />

      {watchParty === undefined ? null : (
        <APartyPanel
          isOpen={isPartying}
          kind="listen"
          watchParty={watchParty}
          mediaId={track.id}
          people={household}
          onClose={() => {
            setIsPartying(false);
          }}
        />
      )}
    </View>
  );
};

TheMusicPlayer.displayName = 'TheMusicPlayer';

export { TheMusicPlayer };
