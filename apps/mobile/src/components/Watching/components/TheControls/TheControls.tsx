import { Shuffle } from '@keyline-icons/react-native';
import {
  Info,
  ListVideo,
  UserSearch,
  Lock,
  Pause,
  PictureInPicture,
  Play,
  Settings,
  SkipForward,
  Users,
  Cast,
  X,
} from '@keyline-icons/react-native/fill';
import { useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { TheFrameAt } from '@ValenceMobile/components/Watching/components/TheFrameAt/TheFrameAt';
import { Slider } from '@ValenceMobile/components/Slider/Slider';
import { asAClock } from '@ValenceMobile/components/Watching/asAClock';
import { AirPlayButton } from '@ValenceMobile/components/AirPlayButton/AirPlayButton';
import { ABrightness } from '@ValenceMobile/components/Watching/components/ABrightness/ABrightness';
import { APlayerAction } from '@ValenceMobile/components/Watching/components/APlayerAction/APlayerAction';
import { ASkipStep } from '@ValenceMobile/components/Watching/components/ASkipStep/ASkipStep';
import { PLAYER_LOOK } from '@ValenceMobile/components/Watching/PLAYER_LOOK';
import { TheOnScreenStrip } from '@ValenceMobile/components/Watching/components/TheOnScreenStrip/TheOnScreenStrip';
import { chapterAt } from '@ValenceClient/playback/chapterAt';
import { nameOfChapter } from '@ValenceClient/playback/nameOfChapter';
import { timelineMarks } from '@ValenceClient/playback/timelineMarks';
import { FONTS } from '@ValenceNative/theme/FONTS';
import { APlayerCircle } from '@ValenceMobile/components/Watching/components/APlayerCircle/APlayerCircle';
import { APlayerCapsule } from '@ValenceMobile/components/Watching/components/APlayerCapsule/APlayerCapsule';
import { TheBadges } from '@ValenceMobile/components/TheBadges/TheBadges';
import type { TheControlsProps } from './TheControls.types';
import { say } from '@ValenceI18n/say';

const A_STEP = 10;

const FRAME_WIDE = 224;

const BRIGHTNESS_WIDE = 52;

const NO_BADGES: readonly string[] = [];

const { colours, edge, icon: ICON, middle: MIDDLE, slot: SLOT } = PLAYER_LOOK;

const styles = StyleSheet.create({
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  actionsAcross: { alignItems: 'center', marginTop: 10 },
  actionsFit: { flexGrow: 0, maxWidth: '100%' },
  elapsed: {
    color: colours.text,
    fontFamily: FONTS.sans.semibold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    minWidth: 64,
  },
  brightness: { justifyContent: 'center', position: 'absolute' },
  clock: {
    color: colours.text,
    fontFamily: FONTS.sans.semibold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    minWidth: 64,
    textAlign: 'right',
  },
  foot: { gap: 2 },
  frameAt: { alignItems: 'center', bottom: '100%', gap: 4, marginBottom: 8, position: 'absolute' },
  frameClock: {
    color: colours.text,
    fontFamily: FONTS.sans.semibold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  frameChapter: {
    color: colours.text,
    fontFamily: FONTS.sans.bold,
    fontSize: 13,
    maxWidth: FRAME_WIDE,
  },
  head: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  headEnd: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  icon: { alignItems: 'center', height: SLOT, justifyContent: 'center', width: SLOT },
  line: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  middle: {
    alignItems: 'center',
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  middleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 48,
    justifyContent: 'center',
  },
  waiting: { alignItems: 'center', height: MIDDLE, justifyContent: 'center', width: MIDDLE },
  said: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    minWidth: 0,
    overflow: 'hidden',
  },
  playNudge: { marginLeft: 5 },
  scene: { alignItems: 'flex-start', position: 'absolute' },
  slider: { flex: 1 },
  title: { color: colours.text, flexShrink: 1, fontFamily: FONTS.sans.bold, fontSize: 18 },
  whole: {
    backgroundColor: colours.scrim,
    bottom: 0,
    justifyContent: 'space-between',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  year: { color: colours.quiet, fontFamily: FONTS.sans.semibold, fontSize: 14 },
});

/**
 * Everything a viewer reaches for while a film plays, laid out the way the big streaming players
 * have taught everybody to expect.
 *
 * Along the top: what is playing, when it came out and its age rating, and the things done to the
 * player itself — the watch party, AirPlay, picture in picture, locking the controls, the stats for
 * nerds and its settings, the last two nearest the edge — together in one soft capsule, with
 * leaving on a round button of its own. Down the left side, the screen's brightness. In the middle,
 * ten seconds back, play or pause and ten seconds on, each on a soft round button, play the
 * largest. Along the foot, the line through the film with how far in they are and how long is left
 * either side of it, and under it, as pills, the episodes and the next episode.
 *
 * It is drawn white on a scrim rather than in the theme, because what it sits on is a film and not
 * a page. Nothing but the controls themselves takes a touch, so a tap on the picture reaches what
 * is behind and puts them away. It fades rather than appearing, and the middle row is centred on
 * the screen rather than between the other two, which are different heights.
 *
 * @param fade - How far in or out it is, which whoever decides it is showing keeps hold of.
 * @param title - What is playing.
 * @param year - When it came out, where that is known.
 * @param rating - Its age rating and the country whose board gave it, where it has one.
 * @param isPlaying - Whether the picture is moving.
 * @param wait - Whether it is waiting for more of the film, which turns play and pause into
 *   Valence's own loading mark, and whether that mark is finishing.
 * @param at - How far in they are.
 * @param runsFor - How long it runs.
 * @param buffered - How much of it has arrived.
 * @param trickplay - The film's thumbnails, to show the moment being scrubbed to, where it has any.
 * @param segments - The intro, recap and credits, shaded along the line.
 * @param chapters - The chapters the file marks, broken out along the line and named while
 *   scrubbing.
 * @param onPlayPause - Told to stop or start it.
 * @param onSkip - Told to jump, in seconds, forwards or back.
 * @param onSeek - Told where they scrubbed to.
 * @param onTouched - Told they are still there, so this does not fade out from under them.
 * @param onClose - Told they are done watching.
 * @param onLock - Told to lock the controls.
 * @param onPictureInPicture - Told to carry the film on in a picture over everything else.
 * @param onSettings - Told they want the player's settings: quality, speed, sound and subtitles.
 * @param onStats - Told they want the stats for nerds.
 * @param onEpisodes - Told they want another episode, where this is one.
 * @param onNext - Told they want the next episode now, where there is one.
 * @param onOnScreen - Told they want to know who is on screen, where that is known.
 * @param onScreen - Who is on screen and when, shown under the title while it is paused, and what
 *   pressing one of them does.
 * @param shuffle - Whether the episodes that follow are picked at random, and who to tell when it is
 *   pressed, where they may choose.
 * @param onParty - Told they want the watch party, where one can be had.
 * @param onCast - Told they want to choose a Chromecast to play it on, where one can be.
 * @param castingTo - The device it is playing on, while it is cast, said beneath the title.
 * @param screenTimeNote - How much screen time the profile watching has left, or that it is up
 *   after this, said quietly beside the title while it is counted.
 */
const TheControls = ({
  fade,
  title,
  year,
  rating = null,
  isPlaying,
  wait,
  at,
  runsFor,
  buffered,
  trickplay,
  segments = [],
  chapters = [],
  onPlayPause,
  onSkip,
  onSeek,
  onTouched,
  onClose,
  onLock,
  onPictureInPicture,
  onSettings,
  onStats,
  onEpisodes,
  onNext,
  onOnScreen,
  onScreen,
  shuffle,
  onParty,
  onCast,
  castingTo = null,
  screenTimeNote = null,
}: TheControlsProps) => {
  const room = useSafeAreaInsets();
  const [scrubbingTo, setScrubbingTo] = useState<number | null>(null);
  const marks = timelineMarks(segments, chapters, runsFor);
  const scrubbedChapter = scrubbingTo === null ? null : chapterAt(chapters, scrubbingTo);
  const [lineWide, setLineWide] = useState(0);
  const [headTall, setHeadTall] = useState(0);
  const [footTall, setFootTall] = useState(0);
  const left = Math.max(room.left, edge);
  const right = Math.max(room.right, edge);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.whole,
        { opacity: fade, paddingBottom: room.bottom + 14, paddingTop: Math.max(room.top, 14) },
      ]}
    >
      <View
        pointerEvents="box-none"
        style={[styles.head, { paddingLeft: left, paddingRight: right }]}
        onLayout={(event) => {
          setHeadTall(event.nativeEvent.layout.y + event.nativeEvent.layout.height);
        }}
      >
        <View style={styles.said}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>

          {year === null ? null : <Text style={styles.year}>{year}</Text>}

          {rating === null ? null : <TheBadges badges={NO_BADGES} rating={rating} isOnArtwork />}

          {castingTo === null ? null : (
            <Text style={styles.year} numberOfLines={1}>
              {say('common.playingOnLabel', { label: castingTo })}
            </Text>
          )}

          {screenTimeNote === null ? null : (
            <Text style={styles.year} numberOfLines={1}>
              {screenTimeNote}
            </Text>
          )}
        </View>

        <View style={styles.headEnd} pointerEvents="box-none">
          <APlayerCapsule>
            {onParty === undefined ? null : (
              <Button tone="bare" label={say('common.partyMenu.watchParty')} onPress={onParty}>
                <View style={styles.icon}>
                  <Icon of={Users} size={ICON} colour={colours.text} />
                </View>
              </Button>
            )}

            <View style={styles.icon}>
              <AirPlayButton isOverPicture />
            </View>

            {onCast === undefined ? null : (
              <Button tone="bare" label={say('common.cast')} onPress={onCast}>
                <View style={styles.icon}>
                  <Icon
                    of={Cast}
                    size={ICON}
                    colour={castingTo === null ? colours.text : colours.played}
                  />
                </View>
              </Button>
            )}

            <Button
              tone="bare"
              label={say('screens.videoPlayer.playerControls.popOut')}
              onPress={onPictureInPicture}
            >
              <View style={styles.icon}>
                <Icon of={PictureInPicture} size={ICON} colour={colours.text} />
              </View>
            </Button>

            <Button tone="bare" label={say('phone.watching.lockTheControls')} onPress={onLock}>
              <View style={styles.icon}>
                <Icon of={Lock} size={ICON} colour={colours.text} />
              </View>
            </Button>

            <Button tone="bare" label={say('common.statsForNerds')} onPress={onStats}>
              <View style={styles.icon}>
                <Icon of={Info} size={ICON} colour={colours.text} />
              </View>
            </Button>

            <Button tone="bare" label={say('common.settings')} onPress={onSettings}>
              <View style={styles.icon}>
                <Icon of={Settings} size={ICON} colour={colours.text} />
              </View>
            </Button>
          </APlayerCapsule>

          <Button
            tone="bare"
            label={say('phone.watching.theControls.stopWatching')}
            onPress={onClose}
          >
            <APlayerCircle>
              <Icon of={X} size={ICON} colour={colours.text} />
            </APlayerCircle>
          </Button>
        </View>
      </View>

      <View style={styles.middle} pointerEvents="box-none">
        <View style={styles.middleRow} pointerEvents="box-none">
          <ASkipStep by={-A_STEP} isOnChip onSkip={onSkip} />

          <Button
            tone="bare"
            label={isPlaying ? say('common.pause') : say('common.play')}
            onPress={onPlayPause}
          >
            <APlayerCircle size="big">
              {wait?.isShown === true ? (
                <View style={styles.waiting}>
                  <ASpinner
                    colour={colours.text}
                    size={MIDDLE}
                    isFinishing={wait.isFinishing}
                    onFilled={wait.onFilled}
                  />
                </View>
              ) : (
                <View style={isPlaying ? null : styles.playNudge}>
                  <Icon of={isPlaying ? Pause : Play} size={MIDDLE} colour={colours.text} />
                </View>
              )}
            </APlayerCircle>
          </Button>

          <ASkipStep by={A_STEP} isOnChip onSkip={onSkip} />
        </View>
      </View>

      {onScreen === undefined ||
      isPlaying ||
      wait?.isShown === true ||
      scrubbingTo !== null ||
      headTall === 0 ? null : (
        <View
          style={[styles.scene, { left: left + BRIGHTNESS_WIDE, right, top: headTall + 8 }]}
          pointerEvents="box-none"
        >
          <TheOnScreenStrip at={at} {...onScreen} />
        </View>
      )}

      <View
        style={[styles.brightness, { left: left - 8, top: headTall, bottom: footTall }]}
        pointerEvents="box-none"
      >
        <ABrightness onTouched={onTouched} />
      </View>

      <View
        style={[styles.foot, { paddingLeft: left, paddingRight: right }]}
        pointerEvents="box-none"
        onLayout={(event) => {
          setFootTall(event.nativeEvent.layout.height + room.bottom + 14);
        }}
      >
        <View
          style={styles.line}
          pointerEvents="box-none"
          onLayout={(event) => {
            setLineWide(event.nativeEvent.layout.width - 156);
          }}
        >
          {scrubbingTo === null ||
          runsFor <= 0 ||
          (trickplay === null && scrubbedChapter === null) ? null : (
            <View
              style={[
                styles.frameAt,
                {
                  left:
                    78 +
                    Math.min(
                      Math.max((scrubbingTo / runsFor) * lineWide - FRAME_WIDE / 2, -78),
                      Math.max(lineWide - FRAME_WIDE, 0),
                    ),
                  width: FRAME_WIDE,
                },
              ]}
              pointerEvents="none"
            >
              {trickplay === null ? null : (
                <TheFrameAt trickplay={trickplay} seconds={scrubbingTo} wide={FRAME_WIDE} />
              )}
              <Text style={styles.frameClock}>{asAClock(scrubbingTo)}</Text>
              {scrubbedChapter === null ? null : (
                <Text style={styles.frameChapter} numberOfLines={1}>
                  {nameOfChapter(scrubbedChapter.chapter, scrubbedChapter.number)}
                </Text>
              )}
            </View>
          )}

          <Text style={styles.elapsed}>{asAClock(scrubbingTo ?? at)}</Text>

          <View style={styles.slider}>
            <Slider
              label={say('common.moveThroughTitle', { title })}
              value={at}
              furthest={runsFor}
              buffered={buffered}
              colour={colours.text}
              restColour={colours.rest}
              aheadColour={colours.ahead}
              stretches={marks.stretches}
              notches={marks.notches}
              stretchColour={colours.marked}
              notchColour={colours.notch}
              onScrubbing={(to) => {
                setScrubbingTo(to);
                onTouched();
              }}
              onScrubbed={(to) => {
                setScrubbingTo(null);
                onSeek(to);
              }}
            />
          </View>

          <Text style={styles.clock}>{asAClock(Math.max(runsFor - (scrubbingTo ?? at), 0))}</Text>
        </View>

        <View style={styles.actionsAcross} pointerEvents="box-none">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.actionsFit}
            contentContainerStyle={styles.actions}
          >
            {onEpisodes === undefined ? null : (
              <APlayerAction icon={ListVideo} label={say('common.episodes')} onPress={onEpisodes} />
            )}

            {shuffle === undefined ? null : (
              <APlayerAction
                icon={Shuffle}
                label={shuffle.isOn ? say('common.stopShuffling') : say('common.shuffleEpisodes')}
                isChosen={shuffle.isOn}
                onPress={shuffle.onToggle}
              />
            )}

            {onOnScreen === undefined ? null : (
              <APlayerAction
                icon={UserSearch}
                label={say('common.whosOnScreen')}
                onPress={onOnScreen}
              />
            )}

            {onNext === undefined ? null : (
              <APlayerAction
                icon={SkipForward}
                label={say('common.nextEpisode')}
                onPress={onNext}
              />
            )}
          </ScrollView>
        </View>
      </View>
    </Animated.View>
  );
};

TheControls.displayName = 'TheControls';

export { TheControls };
