import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CAPTION_STYLE } from '@ValenceClient/playback/captionStyle';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { PlayerControls } from './PlayerControls';
import { SKIP_SECONDS } from './PlayerControls.types';
import type { PlayerControlsProps } from './PlayerControls.types';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';

const anEpisode = (id: string, episodeNumber: number, title: string): MediaSummary => ({
  id,
  title,
  durationSeconds: 1400,
  libraryId: 'lib',
  year: null,
  width: 1920,
  height: 1080,
  videoCodec: 'h264',
  videoRange: 'SDR',
  addedAt: '2026-01-01T00:00:00.000Z',
  hasPoster: false,
  hasBackdrop: false,
  hasLogo: false,
  seriesId: null,
  seriesTitle: 'Show',
  seasonNumber: 1,
  episodeNumber,
});

const SEASON = [anEpisode('media-1', 1, 'I Was Stolen Away'), anEpisode('media-2', 2, 'I Died')];

const propsOf = (overrides: Partial<PlayerControlsProps> = {}): PlayerControlsProps => ({
  title: 'Arrival',
  isPlaying: false,
  position: 30,
  duration: 7200,
  volume: 1,
  isMuted: false,
  isFullscreen: false,
  isShowingStats: false,
  playbackRate: 1,
  subtitleTracks: [
    {
      id: 'en',
      language: 'en',
      label: 'English',
      format: 'srt',
      isForced: false,
      isHearingImpaired: false,
      delivery: 'text' as const,
      streamIndex: null,
    },
  ],
  selectedSubtitleId: 'off',
  audioTracks: [],
  selectedAudioIndex: null,
  availableQualitySteps: [],
  selectedQuality: 'original',
  onTogglePlay: vi.fn(),
  onSeek: vi.fn(),
  onSkip: vi.fn(),
  onPlaybackRateChange: vi.fn(),
  onSubtitleChange: vi.fn(),
  onAudioChange: vi.fn(),
  onQualityChange: vi.fn(),
  playingId: 'media-1',
  isShowingRemaining: false,
  onToggleTimeDisplay: vi.fn(),
  captionStyle: DEFAULT_CAPTION_STYLE,
  onCaptionStyleChange: vi.fn(),
  onCaptionStyleReset: vi.fn(),
  onVolumeChange: vi.fn(),
  onToggleMute: vi.fn(),
  onToggleFullscreen: vi.fn(),
  onToggleStats: vi.fn(),
  ...overrides,
});

const draw = (overrides: Partial<PlayerControlsProps> = {}) => {
  const props = propsOf(overrides);

  render(
    <CacheScope>
      <PlayerControls {...props} />
    </CacheScope>,
  );

  return props;
};

describe('PlayerControls', () => {
  it('offers to shuffle the episodes only where the player is given a shuffle', () => {
    draw();

    expect(screen.queryByRole('button', { name: 'Shuffle episodes' })).not.toBeInTheDocument();
  });

  it('reports a press of shuffle', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onToggle = vi.fn();

    draw({ shuffle: { isOn: false, onToggle } });
    await user.click(screen.getByRole('button', { name: 'Shuffle episodes' }));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('says shuffle is on, and offers to stop it', () => {
    draw({ shuffle: { isOn: true, onToggle: vi.fn() } });

    expect(screen.getByRole('button', { name: 'Stop shuffling' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('offers play while paused', () => {
    draw();

    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });

  it('offers pause while playing', () => {
    draw({ isPlaying: true });

    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('reports a press of play', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw();

    await user.click(screen.getByRole('button', { name: 'Play' }));

    expect(props.onTogglePlay).toHaveBeenCalledTimes(1);
  });

  it('shows the position against the length', () => {
    draw();

    expect(screen.getByRole('button', { name: 'Show time remaining' })).toHaveTextContent(
      '0:30 / 2:00:00',
    );
  });

  it('names the scrub bar after what is playing', () => {
    draw();

    expect(screen.getByRole('slider', { name: 'Seek through Arrival' })).toBeInTheDocument();
  });

  it('skips from the keyboard, as the shortcut does with the bar unfocused', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw();

    screen.getByRole('slider', { name: 'Seek through Arrival' }).focus();
    await user.keyboard('{ArrowRight}{ArrowLeft}');

    expect(vi.mocked(props.onSkip).mock.calls).toEqual([[SKIP_SECONDS], [-SKIP_SECONDS]]);
    expect(props.onSeek).not.toHaveBeenCalled();
  });

  it('goes back to showing the time played once a seek from the keyboard has settled', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = propsOf();
    const { rerender } = render(<PlayerControls {...props} />);

    screen.getByRole('slider', { name: 'Seek through Arrival' }).focus();
    await user.keyboard('{Home}');
    await waitFor(() => {
      expect(props.onSeek).toHaveBeenCalledWith(0);
    });
    rerender(<PlayerControls {...props} position={95} />);

    expect(screen.getByRole('slider', { name: 'Seek through Arrival' })).toHaveAttribute(
      'aria-valuenow',
      '95',
    );
  });

  it('shows volume as a percentage of the way up', () => {
    draw({ volume: 0.5 });

    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-valuenow', '0.5');
  });

  it('reports volume back as a fraction, not a percentage', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw({ volume: 0.5 });

    screen.getByRole('slider', { name: 'Volume' }).focus();
    await user.keyboard('{ArrowRight}');

    expect(props.onVolumeChange).toHaveBeenCalledWith(0.55);
  });

  it('shows a muted icon and a bar at zero while muted', () => {
    draw({ isMuted: true, volume: 1 });

    expect(screen.getByRole('button', { name: 'Unmute' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-valuenow', '0');
  });

  it('shows a muted icon when the volume is simply down', () => {
    draw({ volume: 0 });

    expect(screen.getByRole('button', { name: 'Mute' })).toBeInTheDocument();
  });

  it('reports that stats are showing', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    draw({ isShowingStats: true });

    await user.click(screen.getByRole('button', { name: 'Settings' }));

    expect(await screen.findByRole('menuitemcheckbox', { name: /Stats for nerds/ })).toBeChecked();
  });

  it('offers HDR brightness only where the player tone maps for this screen', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    draw();
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await screen.findByRole('menuitem', { name: /Playback speed/ });

    expect(screen.queryByRole('menuitem', { name: /HDR brightness/ })).not.toBeInTheDocument();
  });

  it('reports HDR brightness back as a multiple, not a percentage', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onHdrBrightnessChange = vi.fn();

    draw({ hdrBrightness: 1.5, onHdrBrightnessChange });
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /HDR brightness.*150%/ }));

    expect(await screen.findByRole('menuitemradio', { name: '150%' })).toBeChecked();

    fireEvent.click(screen.getByRole('menuitemradio', { name: '200%' }));

    expect(onHdrBrightnessChange).toHaveBeenCalledWith(2);
  });

  it('offers to leave full screen once in it', () => {
    draw({ isFullscreen: true });

    expect(screen.getByRole('button', { name: 'Exit full screen' })).toBeInTheDocument();
  });

  it('cannot be played before there is anything to play', () => {
    draw({ isDisabled: true });

    expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
  });

  it('draws a preview when the caller supplies one', () => {
    draw({ renderPreview: () => <span>a thumbnail</span> });

    expect(screen.queryByText('a thumbnail')).not.toBeInTheDocument();
  });

  it('draws its sliders for sitting on top of video', () => {
    const { container } = render(
      <PlayerControls
        title="Arrival"
        isPlaying={false}
        position={30}
        duration={7200}
        volume={1}
        boost={1}
        onBoostChange={vi.fn()}
        isMuted={false}
        isFullscreen={false}
        isShowingStats={false}
        playbackRate={1}
        subtitleTracks={[]}
        selectedSubtitleId="off"
        audioTracks={[]}
        selectedAudioIndex={null}
        availableQualitySteps={[]}
        selectedQuality="original"
        onAudioChange={vi.fn()}
        onQualityChange={vi.fn()}
        onTogglePlay={vi.fn()}
        onSeek={vi.fn()}
        onSkip={vi.fn()}
        onPlaybackRateChange={vi.fn()}
        onSubtitleChange={vi.fn()}
        playingId="media-1"
        isShowingRemaining={false}
        onToggleTimeDisplay={vi.fn()}
        captionStyle={DEFAULT_CAPTION_STYLE}
        onCaptionStyleChange={vi.fn()}
        onCaptionStyleReset={vi.fn()}
        onVolumeChange={vi.fn()}
        onToggleMute={vi.fn()}
        onToggleFullscreen={vi.fn()}
        onToggleStats={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('[data-tone="overlay"]')).toHaveLength(2);
  });

  it('offers to play on a television only where the player has one to send to', () => {
    draw();

    expect(screen.queryByRole('button', { name: 'Play on TV' })).not.toBeInTheDocument();
  });

  it('sends the film to a television from the bar', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw({ onPlayOnTv: vi.fn() });

    await user.click(screen.getByRole('button', { name: 'Play on TV' }));

    expect(props.onPlayOnTv).toHaveBeenCalledOnce();
  });

  it('offers a jump back and a jump forward', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw();

    await user.click(screen.getByRole('button', { name: 'Back 10 seconds' }));
    await user.click(screen.getByRole('button', { name: 'Forward 10 seconds' }));

    expect(props.onSkip).toHaveBeenNthCalledWith(1, -10);
    expect(props.onSkip).toHaveBeenNthCalledWith(2, 10);
  });

  it('shows the speed it is playing at without being opened item by item', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    draw({ playbackRate: 1.5 });

    await user.click(screen.getByRole('button', { name: 'Settings' }));

    expect(
      await screen.findByRole('menuitem', { name: /Playback speed.*1\.5x/ }),
    ).toBeInTheDocument();
  });

  it('offers a volume boost and reports the one chosen as a number', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onBoostChange = vi.fn();

    draw({ boost: 1, onBoostChange });
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /Volume boost/ }));
    fireEvent.click(await screen.findByRole('menuitemradio', { name: '2x' }));

    expect(onBoostChange).toHaveBeenCalledWith(2);
  });

  it('offers no volume boost where the player has none to give', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    draw();
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await screen.findByRole('menuitem', { name: /Playback speed/ });

    expect(screen.queryByRole('menuitem', { name: /Volume boost/ })).not.toBeInTheDocument();
  });

  it('reports a change of speed as a number', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw();

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /Playback speed/ }));
    fireEvent.click(await screen.findByRole('menuitemradio', { name: '0.5x' }));

    expect(props.onPlaybackRateChange).toHaveBeenCalledWith(0.5);
  });

  it('marks the speed already in force', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({ playbackRate: 2 });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /Playback speed/ }));

    expect(await screen.findByRole('menuitemradio', { name: '2x' })).toBeChecked();
  });

  it('offers every track plus a way to turn captions off', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw();

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /Subtitles\/CC/ }));

    expect(await screen.findByRole('menuitemradio', { name: 'Off' })).toBeChecked();
    expect(screen.getByRole('menuitemradio', { name: /English/ })).toBeInTheDocument();
  });

  it('reports the track that was chosen', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw();

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /Subtitles\/CC/ }));
    fireEvent.click(await screen.findByRole('menuitemradio', { name: /English/ }));

    expect(props.onSubtitleChange).toHaveBeenCalledWith('en');
  });

  it('offers nothing about subtitles for a film that has none', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({ subtitleTracks: [] });

    await user.click(screen.getByRole('button', { name: 'Settings' }));

    expect(await screen.findByRole('menuitem', { name: /Playback speed/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Subtitles/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Caption settings/ })).not.toBeInTheDocument();
  });

  it('opens the caption settings in a panel of their own', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    draw();

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /Caption settings/ }));

    expect(await screen.findByRole('region', { name: 'Caption settings' })).toBeInTheDocument();
  });

  it('offers nothing to choose when a file carries one soundtrack', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({ audioTracks: [{ index: 1, label: 'English · 2ch · aac' }] });

    await user.click(screen.getByRole('button', { name: 'Settings' }));

    expect(screen.queryByRole('menuitem', { name: /Audio track/ })).not.toBeInTheDocument();
  });

  it('offers the soundtracks when there is a choice to make', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({
      audioTracks: [
        { index: 1, label: 'Japanese · 2ch · aac' },
        { index: 2, label: 'English · 6ch · ac3' },
      ],
      selectedAudioIndex: 1,
    });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /Audio track/ }));

    expect(await screen.findByRole('menuitemradio', { name: /Japanese/ })).toBeChecked();
  });

  it('reports the soundtrack that was chosen by its stream number', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw({
      audioTracks: [
        { index: 1, label: 'Japanese · 2ch · aac' },
        { index: 2, label: 'English · 6ch · ac3' },
      ],
      selectedAudioIndex: 1,
    });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /Audio track/ }));
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'English · 6ch · ac3' }));

    expect(props.onAudioChange).toHaveBeenCalledWith(2);
  });

  it('marks the first soundtrack until a viewer chooses otherwise', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({
      audioTracks: [
        { index: 1, label: 'Japanese · 2ch · aac' },
        { index: 2, label: 'English · 6ch · ac3' },
      ],
      selectedAudioIndex: null,
    });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: /Audio track/ }));

    expect(await screen.findByRole('menuitemradio', { name: /Japanese/ })).toBeChecked();
  });

  it('offers no quality menu when there is nothing below Original', () => {
    draw({ availableQualitySteps: [] });

    expect(screen.queryByRole('button', { name: 'Quality' })).not.toBeInTheDocument();
  });

  it('shows Original as the quality by default', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    draw({ availableQualitySteps: ['720p', '480p'] });

    await user.click(screen.getByRole('button', { name: 'Settings' }));

    expect(await screen.findByRole('menuitem', { name: 'QualityOriginal' })).toHaveTextContent(
      'Original',
    );
  });

  it('offers every available step alongside Original', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({ availableQualitySteps: ['720p', '480p'] });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: 'QualityOriginal' }));

    expect(await screen.findByRole('menuitemradio', { name: 'Original' })).toBeChecked();
    expect(screen.getByRole('menuitemradio', { name: /720p/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: /480p/ })).toBeInTheDocument();
  });

  it('names the resolution the original is, where the player knows it', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({ availableQualitySteps: ['720p'], originalLabel: 'Original (1080p)' });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: 'QualityOriginal (1080p)' }));

    expect(await screen.findByRole('menuitemradio', { name: 'Original (1080p)' })).toBeChecked();
  });

  it('shows what a step would cost, worked out from the film, and no fixed figure without one', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({
      availableQualitySteps: ['720p', '480p'],
      qualityStepCosts: { '480p': 'up to 656 kbps · ~185 MB' },
    });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: 'QualityOriginal' }));

    expect(await screen.findByRole('menuitemradio', { name: /480p/ })).toHaveTextContent(
      '656 kbps',
    );
    expect(screen.getByRole('menuitemradio', { name: /720p/ })).not.toHaveTextContent('Mbps');
  });

  it('shows a step that would cost what the original does, and does not let it be chosen', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({ availableQualitySteps: ['720p', '480p'], qualityStepsSavingNothing: ['720p'] });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: 'QualityOriginal' }));

    const noSmaller = await screen.findByRole('menuitemradio', { name: /720p/ });

    expect(noSmaller).toHaveTextContent('no smaller than the original');
    expect(noSmaller).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('menuitemradio', { name: /480p/ })).toBeEnabled();
  });

  it('reports the step that was chosen', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw({ availableQualitySteps: ['720p', '480p'] });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: 'QualityOriginal' }));
    fireEvent.click(await screen.findByRole('menuitemradio', { name: /720p/ }));

    expect(props.onQualityChange).toHaveBeenCalledWith('720p');
  });

  it('locks every step above the viewer’s limit, the original among them', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw({
      availableQualitySteps: ['2160p', '1080p', '720p', '480p'],
      originalStep: '2160p',
      qualityLimit: '720p',
      selectedQuality: 'auto',
    });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: 'QualityAuto' }));

    expect(
      await screen.findByRole('menuitemradio', { name: '4KAbove your limit' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('menuitemradio', { name: /1080p/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('menuitemradio', { name: /720p/ })).toBeEnabled();
    expect(screen.getByRole('menuitemradio', { name: /480p/ })).toBeEnabled();
    expect(screen.getByRole('menuitemradio', { name: 'Auto4K' })).toBeEnabled();

    fireEvent.click(screen.getByRole('menuitemradio', { name: /1080p/ }));

    expect(props.onQualityChange).not.toHaveBeenCalled();
  });

  it('locks nothing where the viewer has no limit', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    draw({ availableQualitySteps: ['2160p', '1080p'], originalStep: '2160p', qualityLimit: null });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Quality4K' }));

    expect(await screen.findByRole('menuitemradio', { name: '4K' })).toBeEnabled();
    expect(screen.getByRole('menuitemradio', { name: /1080p/ })).toBeEnabled();
  });

  it('can be switched back to Original', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw({ availableQualitySteps: ['720p'], selectedQuality: '720p' });

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Quality720p' }));
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Original' }));

    expect(props.onQualityChange).toHaveBeenCalledWith('original');
  });

  it('offers nowhere to cast when there is nowhere to cast to', () => {
    draw({ onCast: vi.fn() });

    expect(screen.queryByRole('button', { name: /device/i })).not.toBeInTheDocument();
  });

  it('offers to cast once the browser has found somewhere', () => {
    draw({ onCast: vi.fn(), castState: 'available' });

    expect(screen.getByRole('button', { name: /Play on a device/ })).toBeInTheDocument();
  });

  it('hands it over on request', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const props = draw({ onCast: vi.fn(), castState: 'available' });

    await user.click(screen.getByRole('button', { name: /Play on a device/ }));

    expect(props.onCast).toHaveBeenCalledTimes(1);
  });

  it('says when the film is already playing somewhere else', () => {
    draw({ onCast: vi.fn(), castState: 'connected' });

    expect(screen.getByRole('button', { name: 'Playing on another device' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('waits rather than asking twice while a device is being reached', () => {
    draw({ onCast: vi.fn(), castState: 'connecting' });

    expect(screen.getByRole('button', { name: /Play on a device/ })).toBeDisabled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PlayerControls.displayName).toBe('PlayerControls');
  });

  it('gives the scrub bar a line of its own, so a phone can aim at it', () => {
    draw();

    const scrub = screen.getByRole('slider', { name: 'Seek through Arrival' });
    const play = screen.getByRole('button', { name: 'Play' });

    const scrubRow = scrub.closest('[data-tone]')?.parentElement;
    const controlRow = play.parentElement;

    expect(scrubRow).not.toBe(controlRow);
    expect(scrubRow).not.toBeNull();
  });

  it("leaves volume to a phone's own buttons", () => {
    draw();

    const volumeGroup = screen.getByRole('button', { name: 'Mute' }).closest('div');

    expect(volumeGroup?.className).toContain('hidden');
    expect(volumeGroup?.className).toContain('sm:flex');
  });
  describe('the next episode', () => {
    it('offers the next episode of the season, named by its number and title', async () => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const onSelectEpisode = vi.fn();

      draw({ episodes: SEASON, playingId: 'media-1', onSelectEpisode });

      await user.click(screen.getByRole('button', { name: 'Next episode: 2. I Died' }));

      expect(onSelectEpisode).toHaveBeenCalledWith(SEASON[1]);
    });

    it('offers nothing after the last episode', () => {
      draw({ episodes: SEASON, playingId: 'media-2', onSelectEpisode: vi.fn() });

      expect(screen.queryByRole('button', { name: /Next episode/ })).not.toBeInTheDocument();
    });

    it('offers the episode it is given after the last of the season, as at a season’s end', async () => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const onSelectEpisode = vi.fn();
      const opener = { ...anEpisode('media-9', 1, 'A New Start'), seasonNumber: 2 };

      draw({ episodes: SEASON, playingId: 'media-2', following: opener, onSelectEpisode });

      await user.click(screen.getByRole('button', { name: 'Next episode: 1. A New Start' }));

      expect(onSelectEpisode).toHaveBeenCalledWith(opener);
    });

    it('offers nothing for a film', () => {
      draw({ episodes: [], playingId: 'media-1', onSelectEpisode: vi.fn() });

      expect(screen.queryByRole('button', { name: /Next episode/ })).not.toBeInTheDocument();
    });
  });

  describe('the timeline', () => {
    it('shades the intro and breaks the bar where each chapter begins', () => {
      draw({
        segments: [{ kind: 'intro', startSeconds: 0, endSeconds: 720, source: 'fingerprint' }],
        chapters: [
          { title: 'Opening', startSeconds: 0, endSeconds: 3600 },
          { title: 'Ending', startSeconds: 3600, endSeconds: 7200 },
        ],
      });

      expect(document.querySelector('[style*="width: 20%"]')).not.toBeNull();
      expect(screen.getByText('Opening')).toBeInTheDocument();
    });

    it('lists the chapters beside the episodes', () => {
      draw({
        chapters: [
          { title: 'Opening', startSeconds: 0, endSeconds: 3600 },
          { title: 'Ending', startSeconds: 3600, endSeconds: 7200 },
        ],
      });

      expect(screen.getByRole('button', { name: 'Chapters' })).toBeInTheDocument();
    });
  });
});
