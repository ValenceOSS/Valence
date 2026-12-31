import { useState } from "react";
import {
  CaptionsOff,
  Cast,
  CircleActivity,
  Clock,
  Gauge,
  Headphones,
  Minus,
  PictureInPicture,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shuffle,
  SignalHigh,
  SkipForward,
  Subtitles,
  Sun,
  Tv,
  TypeOutline,
  VolumePlus,
} from "@keyline-icons/react";
import {
  Captions as CaptionsFilled,
  Cast as CastFilled,
  PictureInPicture as PictureInPictureFilled,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { DropdownSubmenu } from "@ValenceLabs/core/components/DropdownSubmenu/DropdownSubmenu";
import { DropdownSwitchItem } from "@ValenceLabs/core/components/DropdownSwitchItem/DropdownSwitchItem";
import { MediaPlayerControls } from "@ValenceLabs/core/components/MediaPlayerControls/MediaPlayerControls";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { describeEpisodeNumbers } from "@ValenceCore/functions/describeEpisodeNumbers";
import { nextEpisode } from "@ValenceCore/functions/nextEpisode";
import { SUBTITLES_OFF } from "@ValenceClient/playback/fetchSubtitles";
import { qualityStepDetail } from "@ValenceClient/playback/qualityStepDetail";
import { QUALITY_STEPS } from "@ValenceContracts/schemas/QualityStep";
import { isAboveQuality } from "@ValenceContracts/functions/isAboveQuality";
import type { QualityStepId } from "@ValenceContracts/schemas/QualityStep";
import { CaptionSettings } from "@ValenceScreens/components/VideoPlayer/components/CaptionSettings/CaptionSettings";
import { ChapterMenu } from "@ValenceScreens/components/VideoPlayer/components/ChapterMenu/ChapterMenu";
import { chapterAt } from "@ValenceClient/playback/chapterAt";
import { nameOfChapter } from "@ValenceClient/playback/nameOfChapter";
import { EpisodeMenu } from "@ValenceScreens/components/VideoPlayer/components/EpisodeMenu/EpisodeMenu";
import {
  SKIP_SECONDS,
  BOOST_STEPS,
} from "@ValenceScreens/components/VideoPlayer/components/PlayerControls/PlayerControls.types";
import { resolutionIconOf } from "@ValenceScreens/components/VideoPlayer/components/PlayerControls/resolutionIconOf";
import { PLAYBACK_RATES } from "@ValenceClient/playback/PLAYBACK_RATES";
import { SUBTITLE_STEP_SECONDS } from "@ValenceClient/playback/SUBTITLE_STEP_SECONDS";
import { describePlaybackRate } from "@ValenceClient/playback/describePlaybackRate";
import { describeSubtitleOffset } from "@ValenceClient/playback/describeSubtitleOffset";
import type { PlayerControlsProps } from "@ValenceScreens/components/VideoPlayer/components/PlayerControls/PlayerControls.types";
import { t } from "@ValenceI18n/t";

const FETCH = "fetch:";

const HDR_BRIGHTNESS_PERCENT = [50, 75, 100, 125, 150, 200, 250, 300] as const;

/**
 * The tier icon a quality choice carries, where its rung is known.
 *
 * @param step - The rung, if known.
 * @returns The icon to set on the choice, or nothing.
 */
const tierOf = (step: QualityStepId | null) =>
  step === null ? {} : { icon: resolutionIconOf(step) };

const rateLabel = (rate: number): string => `${rate.toString()}x`;

/**
 * The bar over the bottom of the video, and everything reachable from it: the scrubber and its
 * preview, play, skip and volume, and the menus for subtitles, audio, quality, speed, caption
 * appearance and the rest of the season. Holds no state about the viewing itself — every control
 * reports what was pressed and is told afterwards what happened, so that the player remains the one
 * place that knows what is going on.
 *
 * @param title - What is playing.
 * @param isPlaying - Whether it is playing at the moment.
 * @param position - Where the viewer is.
 * @param duration - How long it runs.
 * @param volume - How loud it is.
 * @param hdrBrightness - How bright HDR is drawn on this screen, where it is tone mapped for one
 *   that is not HDR; nothing offers the control.
 * @param isMuted - Whether it is silenced.
 * @param isFullscreen - Whether the player fills the screen.
 * @param isShowingStats - Whether the statistics panel is open.
 * @param playbackRate - How fast it is playing.
 * @param subtitleTracks - The subtitle tracks available.
 * @param selectedSubtitleId - The subtitle track in use, if any.
 * @param fetchableSubtitles - Languages a subtitle could be fetched in, listed after the tracks.
 * @param fetchingSubtitle - The language being fetched, if one is.
 * @param onFetchSubtitle - Called with a language to fetch a subtitle in and switch it on.
 * @param audioTracks - The audio tracks available.
 * @param selectedAudioIndex - The audio track in use, if the player has settled on one.
 * @param availableQualitySteps - The rungs of the ladder this session offers.
 * @param qualityLimit - The highest rung the viewer may play, above which rungs show a lock.
 * @param originalLabel - What the file as it is on the server is called, with its resolution.
 * @param originalStep - The rung the file as it is on the server matches, for its tier icon.
 * @param qualityStepsSavingNothing - Smaller qualities that would cost about what the original does,
 *   shown but not offered.
 * @param qualityStepCosts - What each rung would actually cost, where the session has worked it out.
 * @param selectedQuality - Whether quality is being chosen automatically or pinned to a rung.
 * @param autoRung - The rung auto has settled on, shown beside it.
 * @param isDisabled - Whether the controls are inert, as they are while a session is starting.
 * @param onTogglePlay - Called to play or pause.
 * @param onSeek - Called with where the viewer scrubbed to.
 * @param onSkip - Called with how far to jump, forwards or back.
 * @param onPlaybackRateChange - Called with the speed they chose.
 * @param onSubtitleChange - Called with the subtitle track they chose.
 * @param onAudioChange - Called with the audio track they chose.
 * @param onQualityChange - Called with the quality they chose.
 * @param episodes - Every episode of the programme, where this is one.
 * @param playingId - Which of those episodes is on now, which also decides the next one offered.
 * @param following - The episode offered next, where the caller knows better than the episodes
 *   given do; worked out from them where not given.
 * @param onSelectEpisode - Called with an episode they chose to play instead.
 * @param watchedFractionFor - How to ask how far through a given episode they are.
 * @param shuffle - Whether the episodes that follow are picked at random, and who to tell when the
 *   shuffle button is pressed, where the viewer may choose.
 * @param onMenuOpenChange - Called as a menu opens or closes, so the bar is not hidden beneath one.
 * @param isShowingRemaining - Whether the clock counts down to the end or up from the start.
 * @param onToggleTimeDisplay - Called to swap between those two.
 * @param captionStyle - How captions are drawn, offered for changing unless the track chosen is a
 *   script that draws itself.
 * @param onCaptionStyleChange - Called with a change to that.
 * @param onCaptionStyleReset - Called to put caption appearance back to its defaults.
 * @param onVolumeChange - Called with the volume they set.
 * @param onHdrBrightnessChange - Called with the HDR brightness they set.
 * @param onToggleMute - Called to silence or unsilence.
 * @param onToggleFullscreen - Called to enter or leave fullscreen.
 * @param onToggleStats - Called to open or close the statistics panel.
 * @param subtitleOffsetSeconds - How far subtitles are nudged from where the file puts them.
 * @param onSubtitleOffsetChange - Called with a nudge to that.
 * @param onFindSubtitles - Opens the search for subtitles on subtitle sites, where the person
 *   watching may fetch them.
 * @param castState - Whether there is anywhere to cast to, and whether it is in use.
 * @param onCast - Called to cast to another device.
 * @param onPlayOnTv - Called to send the film to one of this person's televisions, where one is open.
 * @param onPopOut - Called to move the video into a floating window.
 * @param isPoppedOut - Whether it is already in one.
 * @param isLive - Whether this is a live channel, which has no timeline to move along, no
 *   skipping and no speed: what is on now shows along the top in place of the timeline instead.
 * @param liveDetail - For a live channel, when what is on now began and ends.
 * @param partyMenu - The watch party control, where this viewing can be one.
 * @param onScreenMenu - Who is in the scene and what is playing, where that is known.
 * @param segments - The intro, recap and credits, shaded along the timeline.
 * @param chapters - The chapters the file marks, broken out along the timeline, named while
 *   scrubbing and listed beside the episodes.
 * @param renderPreview - How to draw the frame under the pointer while scrubbing.
 * @param renderChapterFrame - How to draw the picture where a chapter starts, in the chapter grid.
 */
const PlayerControls = ({
  title,
  isPlaying,
  position,
  duration,
  volume,
  boost,
  hdrBrightness,
  isMuted,
  isFullscreen,
  isShowingStats,
  playbackRate,
  subtitleTracks,
  fetchableSubtitles = [],
  fetchingSubtitle = null,
  onFetchSubtitle,
  selectedSubtitleId,
  audioTracks,
  selectedAudioIndex,
  availableQualitySteps,
  qualityLimit = null,
  originalLabel = t("common.original"),
  originalStep = null,
  qualityStepsSavingNothing = [],
  qualityStepCosts = {},
  selectedQuality,
  autoRung = "original",
  isDisabled = false,
  isLive = false,
  liveDetail,
  onTogglePlay,
  onSeek,
  onSkip,
  onPlaybackRateChange,
  onSubtitleChange,
  onAudioChange,
  onQualityChange,
  playingId,
  episodes = [],
  following: givenFollowing,
  onSelectEpisode,
  watchedFractionFor,
  shuffle,
  onMenuOpenChange,
  isShowingRemaining,
  onToggleTimeDisplay,
  captionStyle,
  onCaptionStyleChange,
  onCaptionStyleReset,
  onVolumeChange,
  onBoostChange,
  onHdrBrightnessChange,
  onToggleMute,
  onToggleFullscreen,
  onPopOut,
  isPoppedOut = false,
  castState = "unavailable",
  onCast,
  onPlayOnTv,
  onToggleStats,
  subtitleOffsetSeconds = 0,
  onSubtitleOffsetChange,
  onFindSubtitles,
  renderPreview,
  renderChapterFrame,
  partyMenu,
  onScreenMenu,
  segments = [],
  chapters = [],
}: PlayerControlsProps) => {
  const playing = episodes.find((episode) => episode.id === playingId);
  const following =
    givenFollowing !== undefined
      ? givenFollowing
      : playing === undefined
        ? null
        : nextEpisode(episodes, playing);

  const [scrubbedTo, setScrubbedTo] = useState<number | null>(null);
  const [scrubbedWhile, setScrubbedWhile] = useState(`${playingId}|${title}`);
  const [isStyling, setIsStyling] = useState(false);

  if (scrubbedWhile !== `${playingId}|${title}`) {
    setScrubbedWhile(`${playingId}|${title}`);
    setScrubbedTo(null);
  }

  const shownPosition = scrubbedTo ?? position;
  const originalName =
    originalStep === null
      ? originalLabel
      : (QUALITY_STEPS.find((entry) => entry.id === originalStep)?.label ?? originalLabel);
  const qualityRungs = availableQualitySteps.filter((step) => step !== originalStep);
  const isSubtitled = selectedSubtitleId !== SUBTITLES_OFF;
  const previewOf = (seconds: number) => {
    const found = chapterAt(chapters, seconds);

    return (
      <div className="flex flex-col items-center">
        {renderPreview?.(seconds)}
        {found === null ? null : (
          <span className="-mt-2 mb-3 max-w-64 truncate text-xs font-medium text-(--player-ink-soft)">
            {nameOfChapter(found.chapter, found.number)}
          </span>
        )}
      </div>
    );
  };

  const settings = isLive ? null : (
    <Button
      variant="ghost"
      size="lg"
      shape="pill"
      icon={Settings}
      label={t("common.settings")}
      disabled={isDisabled}
    >
      <ButtonMenu
        side="top"
        align="end"
        {...(onMenuOpenChange === undefined ? {} : { onOpenChange: onMenuOpenChange })}
      >
        {audioTracks.length < 2 ? null : (
          <DropdownSubmenu
            label={
              <>
                {t("screens.videoPlayer.playerControls.audioTrack")}
                <span className="ms-auto ps-3 text-muted">
                  {audioTracks.find(
                    (track) => track.index === (selectedAudioIndex ?? audioTracks[0]?.index),
                  )?.label ?? ""}
                </span>
              </>
            }
            icon={Headphones}
          >
            <DropdownRadioGroup
              value={(selectedAudioIndex ?? audioTracks[0]?.index ?? 0).toString()}
              onValueChange={(id: string) => {
                onAudioChange(Number(id));
              }}
            >
              {audioTracks.map((track) => (
                <DropdownRadioItem key={track.index} value={track.index.toString()}>
                  {track.label}
                </DropdownRadioItem>
              ))}
            </DropdownRadioGroup>
          </DropdownSubmenu>
        )}

        {subtitleTracks.length === 0 && fetchableSubtitles.length === 0 ? null : (
          <DropdownSubmenu
            label={
              <>
                {t("screens.videoPlayer.playerControls.subtitlesAndCaptions")}
                <span className="ms-auto ps-3 text-muted">
                  {isSubtitled
                    ? (subtitleTracks.find((track) => track.id === selectedSubtitleId)?.label ?? "")
                    : t("common.off")}
                </span>
              </>
            }
            icon={Subtitles}
          >
            <DropdownRadioGroup
              value={fetchingSubtitle === null ? selectedSubtitleId : `${FETCH}${fetchingSubtitle}`}
              onValueChange={(id: string) => {
                if (id.startsWith(FETCH)) {
                  onFetchSubtitle?.(id.slice(FETCH.length));

                  return;
                }

                onSubtitleChange(id);
              }}
            >
              <DropdownRadioItem value={SUBTITLES_OFF}>{t("common.off")}</DropdownRadioItem>
              {subtitleTracks.map((track) => (
                <DropdownRadioItem
                  key={track.id}
                  value={track.id}
                  {...(track.format === "" ? {} : { detail: track.format.toUpperCase() })}
                >
                  {track.label}
                </DropdownRadioItem>
              ))}
              {(onFetchSubtitle === undefined ? [] : fetchableSubtitles).map((language) => (
                <DropdownRadioItem
                  key={language.code}
                  value={`${FETCH}${language.code}`}
                  detail={
                    fetchingSubtitle === language.code
                      ? t("screens.videoPlayer.playerControls.fetchingSubtitle")
                      : t("screens.videoPlayer.playerControls.fetchSubtitle")
                  }
                >
                  {language.label}
                </DropdownRadioItem>
              ))}
            </DropdownRadioGroup>
          </DropdownSubmenu>
        )}

        {onFindSubtitles === undefined ? null : (
          <DropdownItem icon={Search} onClick={onFindSubtitles}>
            {t("screens.videoPlayer.playerControls.findSubtitles")}
          </DropdownItem>
        )}

        {!isSubtitled || onSubtitleOffsetChange === undefined ? null : (
          <DropdownSubmenu
            label={`${t("common.subtitleTiming")} · ${describeSubtitleOffset(subtitleOffsetSeconds)}`}
            icon={Clock}
          >
            <DropdownItem
              icon={Minus}
              closeOnClick={false}
              onClick={() => {
                onSubtitleOffsetChange(subtitleOffsetSeconds - SUBTITLE_STEP_SECONDS);
              }}
            >
              {t("screens.videoPlayer.playerControls.subtitlesEarlier")}
            </DropdownItem>
            <DropdownItem
              icon={RefreshCw}
              closeOnClick={false}
              onClick={() => {
                onSubtitleOffsetChange(0);
              }}
            >
              {t("screens.videoPlayer.playerControls.subtitlesInTime")}
            </DropdownItem>
            <DropdownItem
              icon={Plus}
              closeOnClick={false}
              onClick={() => {
                onSubtitleOffsetChange(subtitleOffsetSeconds + SUBTITLE_STEP_SECONDS);
              }}
            >
              {t("screens.videoPlayer.playerControls.subtitlesLater")}
            </DropdownItem>
          </DropdownSubmenu>
        )}

        {subtitleTracks.length === 0 ? null : (
          <DropdownItem
            icon={TypeOutline}
            onClick={() => {
              setIsStyling(true);
            }}
          >
            {t("common.captionSettings")}
          </DropdownItem>
        )}

        <DropdownSubmenu
          label={
            <>
              {t("screens.videoPlayer.playerControls.playbackSpeed")}
              <span className="ms-auto ps-3 text-muted">{describePlaybackRate(playbackRate)}</span>
            </>
          }
          icon={Gauge}
        >
          <DropdownRadioGroup
            value={playbackRate.toString()}
            onValueChange={(id: string) => {
              onPlaybackRateChange(Number(id));
            }}
          >
            {PLAYBACK_RATES.map((rate) => (
              <DropdownRadioItem key={rate} value={rate.toString()}>
                {describePlaybackRate(rate)}
              </DropdownRadioItem>
            ))}
          </DropdownRadioGroup>
        </DropdownSubmenu>

        {boost === undefined || onBoostChange === undefined ? null : (
          <DropdownSubmenu
            label={
              <>
                {t("screens.videoPlayer.playerControls.volumeBoost")}
                <span className="ms-auto ps-3 text-muted">
                  {boost === 1 ? t("common.off") : rateLabel(boost)}
                </span>
              </>
            }
            icon={VolumePlus}
          >
            <DropdownRadioGroup
              value={boost.toString()}
              onValueChange={(id: string) => {
                onBoostChange(Number(id));
              }}
            >
              {BOOST_STEPS.map((step) => (
                <DropdownRadioItem key={step} value={step.toString()}>
                  {step === 1 ? t("common.off") : rateLabel(step)}
                </DropdownRadioItem>
              ))}
            </DropdownRadioGroup>
          </DropdownSubmenu>
        )}

        {hdrBrightness === undefined || onHdrBrightnessChange === undefined ? null : (
          <DropdownSubmenu
            label={
              <>
                {t("screens.videoPlayer.playerControls.hdrBrightness")}
                <span className="ms-auto ps-3 text-muted">
                  {`${Math.round(hdrBrightness * 100).toString()}%`}
                </span>
              </>
            }
            icon={Sun}
          >
            <DropdownRadioGroup
              value={Math.round(hdrBrightness * 100).toString()}
              onValueChange={(id: string) => {
                onHdrBrightnessChange(Number(id) / 100);
              }}
            >
              {HDR_BRIGHTNESS_PERCENT.map((percent) => (
                <DropdownRadioItem key={percent} value={percent.toString()}>
                  {`${percent.toString()}%`}
                </DropdownRadioItem>
              ))}
            </DropdownRadioGroup>
          </DropdownSubmenu>
        )}

        {availableQualitySteps.length === 0 ? null : (
          <DropdownSubmenu
            label={
              <>
                {t("common.quality")}
                <span className="ms-auto ps-3 text-muted">
                  {selectedQuality === "auto"
                    ? t("common.auto")
                    : selectedQuality === "original"
                      ? originalName
                      : (QUALITY_STEPS.find((entry) => entry.id === selectedQuality)?.label ??
                        selectedQuality)}
                </span>
              </>
            }
            icon={SignalHigh}
          >
            <DropdownRadioGroup
              value={selectedQuality}
              onValueChange={(id: string) => {
                onQualityChange(
                  id === "auto"
                    ? "auto"
                    : (availableQualitySteps.find((step) => step === id) ?? "original"),
                );
              }}
            >
              <DropdownRadioItem
                value="auto"
                {...tierOf(autoRung === "original" ? originalStep : autoRung)}
                detail={
                  autoRung === "original"
                    ? originalName
                    : (QUALITY_STEPS.find((entry) => entry.id === autoRung)?.label ?? autoRung)
                }
              >
                {t("common.auto")}
              </DropdownRadioItem>
              <DropdownRadioItem
                value="original"
                {...tierOf(originalStep)}
                {...(originalStep !== null && isAboveQuality(originalStep, qualityLimit)
                  ? { disabled: true, detail: t("common.aboveYourLimit") }
                  : qualityStepCosts.original === undefined
                    ? {}
                    : { detail: qualityStepCosts.original })}
              >
                {originalName}
              </DropdownRadioItem>
              {qualityRungs.map((id) => {
                const isNoSmaller = qualityStepsSavingNothing.includes(id);
                const detail = qualityStepDetail({ cost: qualityStepCosts[id], isNoSmaller });
                const isLocked = isAboveQuality(id, qualityLimit);

                return (
                  <DropdownRadioItem
                    key={id}
                    value={id}
                    {...tierOf(id)}
                    disabled={isNoSmaller || isLocked}
                    {...(isLocked
                      ? { detail: t("common.aboveYourLimit") }
                      : detail === undefined
                        ? {}
                        : { detail })}
                  >
                    {QUALITY_STEPS.find((entry) => entry.id === id)?.label ?? id}
                  </DropdownRadioItem>
                );
              })}
            </DropdownRadioGroup>
          </DropdownSubmenu>
        )}

        <DropdownSwitchItem
          icon={CircleActivity}
          checked={isShowingStats}
          onCheckedChange={onToggleStats}
        >
          {t("common.statsForNerds")}
        </DropdownSwitchItem>
      </ButtonMenu>
    </Button>
  );

  return (
    <>
      <MediaPlayerControls
        isPlaying={isPlaying}
        isLive={isLive}
        {...(liveDetail === undefined ? {} : { liveDetail })}
        isDisabled={isDisabled}
        position={Math.min(Math.max(shownPosition, 0), Math.max(duration, 0))}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        isFullScreen={isFullscreen}
        isShowingRemaining={isShowingRemaining}
        chapters={
          chapters.length < 2
            ? []
            : chapters.map((chapter, index) => ({
                start: chapter.startSeconds,
                title: nameOfChapter(chapter, index + 1),
              }))
        }
        stretches={segments.map((segment) => ({
          from: segment.startSeconds,
          to: segment.endSeconds,
        }))}
        {...(renderPreview === undefined && chapters.length < 2 ? {} : { preview: previewOf })}
        jump={SKIP_SECONDS}
        onTogglePlay={onTogglePlay}
        onScrub={setScrubbedTo}
        onSeek={(seconds) => {
          setScrubbedTo(null);
          onSeek(seconds);
        }}
        onJump={onSkip}
        onVolumeChange={onVolumeChange}
        onToggleMute={onToggleMute}
        onToggleFullScreen={onToggleFullscreen}
        onToggleRemaining={onToggleTimeDisplay}
        timeOf={formatDuration}
        labels={{
          play: t("common.play"),
          pause: t("common.pause"),
          mute: t("common.mute"),
          unmute: t("common.unmute"),
          volume: t("common.volume"),
          seek: t("common.moveThroughTitle", { title }),
          back: t("screens.videoPlayer.playerControls.backSKIPSECONDSSeconds", {
            SKIP_SECONDS: SKIP_SECONDS.toString(),
          }),
          ahead: t("screens.videoPlayer.playerControls.forwardSKIPSECONDSSeconds", {
            SKIP_SECONDS: SKIP_SECONDS.toString(),
          }),
          fullScreen: t("screens.readerChrome.fillTheScreen"),
          leaveFullScreen: t("screens.readerChrome.leaveFullScreen"),
          live: t("common.live"),
          showRemaining: t("screens.videoPlayer.playerControls.showTheTimeRemaining"),
          showPlayed: t("screens.videoPlayer.playerControls.showTheTimePlayed"),
        }}
        className="static p-0 [background:none]"
        actions={
          <>
            {shuffle === undefined ? null : (
              <Button
                variant="ghost"
                size="lg"
                shape="pill"
                icon={Shuffle}
                label={shuffle.isOn ? t("common.stopShuffling") : t("common.shuffleEpisodes")}
                pressed={shuffle.isOn}
                onClick={shuffle.onToggle}
                disabled={isDisabled}
              />
            )}

            {following === null || onSelectEpisode === undefined ? null : (
              <Button
                variant="ghost"
                size="lg"
                shape="pill"
                icon={SkipForward}
                label={
                  following.episodeNumber === null || following.episodeNumber === undefined
                    ? t("screens.videoPlayer.playerControls.nextEpisodeTitle", {
                        title: following.title,
                      })
                    : t("screens.videoPlayer.playerControls.nextEpisodeNumberTitle", {
                        number: describeEpisodeNumbers(
                          following.episodeNumber,
                          following.episodeNumberEnd,
                        ),
                        title: following.title,
                      })
                }
                onClick={() => {
                  onSelectEpisode(following);
                }}
                disabled={isDisabled}
              />
            )}

            {partyMenu}

            {onScreenMenu}

            {isLive ? null : (
              <ChapterMenu
                {...(onMenuOpenChange === undefined ? {} : { onOpenChange: onMenuOpenChange })}
                chapters={chapters}
                position={position}
                onSeek={onSeek}
                isDisabled={isDisabled}
                {...(renderChapterFrame === undefined ? {} : { renderFrame: renderChapterFrame })}
              />
            )}

            {onSelectEpisode === undefined ? null : (
              <EpisodeMenu
                {...(onMenuOpenChange === undefined ? {} : { onOpenChange: onMenuOpenChange })}
                episodes={episodes}
                playingId={playingId}
                onSelect={onSelectEpisode}
                isDisabled={isDisabled}
                isPlaying={isPlaying}
                {...(watchedFractionFor === undefined ? {} : { watchedFractionFor })}
                {...(shuffle === undefined ? {} : { shuffle })}
              />
            )}

            {subtitleTracks.length === 0 ? null : (
              <Button
                variant="ghost"
                size="lg"
                shape="pill"
                icon={isSubtitled ? CaptionsFilled : CaptionsOff}
                label={
                  isSubtitled
                    ? t("screens.videoPlayer.playerControls.turnSubtitlesOff")
                    : t("screens.videoPlayer.playerControls.turnSubtitlesOn")
                }
                pressed={isSubtitled}
                onClick={() => {
                  onSubtitleChange(
                    isSubtitled ? SUBTITLES_OFF : (subtitleTracks[0]?.id ?? SUBTITLES_OFF),
                  );
                }}
                disabled={isDisabled}
              />
            )}

            {settings}

            {onPlayOnTv === undefined ? null : (
              <Button
                variant="ghost"
                size="lg"
                shape="pill"
                icon={Tv}
                label={t("common.playOnTV")}
                onClick={onPlayOnTv}
              />
            )}

            {onCast === undefined || castState === "unavailable" ? null : (
              <Button
                variant="ghost"
                size="lg"
                shape="pill"
                icon={castState === "connected" ? CastFilled : Cast}
                label={
                  castState === "connected"
                    ? t("common.playingOnAnotherDevice")
                    : t("screens.videoPlayer.playerControls.playOnADeviceYourBrowser")
                }
                pressed={castState === "connected"}
                disabled={castState === "connecting"}
                onClick={onCast}
              />
            )}

            {onPopOut === undefined ? null : (
              <Button
                variant="ghost"
                size="lg"
                shape="pill"
                icon={isPoppedOut ? PictureInPictureFilled : PictureInPicture}
                label={t("screens.videoPlayer.playerControls.popOut")}
                pressed={isPoppedOut}
                onClick={onPopOut}
              />
            )}
          </>
        }
      />

      <Dialog
        open={isStyling}
        onOpenChange={(open) => {
          setIsStyling(open);
          onMenuOpenChange?.(open);
        }}
        label={t("common.captionSettings")}
      >
        <DialogHeader close closeLabel={t("common.close")}>
          <DialogTitle>{t("common.captionSettings")}</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <CaptionSettings
            style={captionStyle}
            onChange={onCaptionStyleChange}
            onReset={onCaptionStyleReset}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

PlayerControls.displayName = "PlayerControls";

export { PlayerControls };
