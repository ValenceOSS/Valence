import {
  addToQueue,
  currentOf,
  cycleRepeat,
  cycleShuffle,
  jumpTo,
  nextIn,
  playNext,
  previousIn,
  clearUpNext,
  moveInQueue,
  removeFromQueue,
  startQueue,
  upcomingIn,
  weavePicks,
} from '@ValenceClient/music/playQueue';
import { playedFromOf } from '@ValenceClient/music/playedFromOf';
import { playableQuality } from '@ValenceClient/music/playableQuality';
import { gainFor } from '@ValenceCore/functions/gainFor';
import { levelledVolume } from '@ValenceClient/music/levelledVolume';
import type { PlayQueue, QueueSource } from '@ValenceClient/music/playQueue';
import type { LiveStation } from '@ValenceClient/music/LiveStation';
import type { PlayingEpisode } from '@ValenceClient/music/PlayingEpisode';
import { MOST_CROSSFADE_SECONDS } from '@ValenceClient/music/musicPreferences';
import type { MusicLevelling, MusicPreferences } from '@ValenceClient/music/musicPreferences';
import type { AudioQuality, MusicTrack } from '@ValenceContracts/schemas/Music';
import type { MusicCommand, MusicNowPlaying } from '@ValenceContracts/schemas/MusicRemote';
import { say } from '@ValenceI18n/say';
import { MOST_TRACKS_PLAYED_REMOTELY } from '@ValenceContracts/constants/MOST_TRACKS_PLAYED_REMOTELY';
import { MOST_TRACKS_QUEUED_REMOTELY } from '@ValenceContracts/constants/MOST_TRACKS_QUEUED_REMOTELY';
import { inGroupsOf } from '@ValenceCore/functions/inGroupsOf';

type AudioLike = {
  src: string;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  paused: boolean;
  play: () => Promise<void>;
  pause: () => void;
  addEventListener: (type: string, listener: () => void) => void;
  lineUp?: (src: string, volume: number) => void;
  crossfade?: (seconds: number) => void;
  release?: () => void;
};

type LinedUp = { src: string; queue: PlayQueue; quality: AudioQuality; volume: number };

type RemoteDevice = { clientId: string; label: string };

type MusicPlayerState = {
  queue: PlayQueue | null;
  current: MusicTrack | null;
  isPlaying: boolean;
  isLoading: boolean;
  positionSeconds: number;
  durationSeconds: number;
  volume: number;
  isMuted: boolean;
  quality: AudioQuality;
  playingQuality: AudioQuality | null;
  levelling: MusicLevelling;
  crossfadeSeconds: number;
  problem: string | null;
  remote: RemoteDevice | null;
  live: LiveStation | null;
  episode: PlayingEpisode | null;
};

type PlayOptions = {
  isOrdered?: boolean;
  isShuffled?: boolean;
  source?: QueueSource | null;
  positionSeconds?: number;
  isPlaying?: boolean;
};

type MusicPlayerDeps = {
  audio: AudioLike;
  streamUrl: (trackId: string, quality: AudioQuality) => string;
  canPlay: (type: string) => boolean;
  fetchTracks: (ids: readonly string[]) => Promise<MusicTrack[]>;
  fetchPicks?: (ids: readonly string[]) => Promise<MusicTrack[]>;
  report: (nowPlaying: MusicNowPlaying | null) => void;
  command: (clientId: string, command: MusicCommand) => Promise<boolean>;
  preferences: {
    read: () => MusicPreferences;
    save: (change: Partial<MusicPreferences>) => void;
  };
  now: () => number;
  random?: () => number;
  reportEveryMs?: number;
};

type MusicPlayer = {
  read: () => MusicPlayerState;
  subscribe: (listener: () => void) => () => void;
  play: (tracks: readonly MusicTrack[], startAt: number, options?: PlayOptions) => void;
  toggle: () => void;
  pause: () => void;
  resume: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  cycleShuffle: () => void;
  cycleRepeat: () => void;
  playNext: (tracks: readonly MusicTrack[]) => void;
  addToQueue: (tracks: readonly MusicTrack[]) => void;
  jumpTo: (at: number) => void;
  removeFromQueue: (at: number) => void;
  moveInQueue: (from: number, to: number) => void;
  clearUpNext: () => void;
  setQuality: (quality: AudioQuality) => void;
  setLevelling: (levelling: MusicLevelling) => void;
  setCrossfade: (seconds: number) => void;
  stop: () => void;
  playStation: (station: LiveStation) => void;
  playEpisode: (episode: PlayingEpisode, positionSeconds: number) => void;
  leave: () => void;
  playOn: (device: RemoteDevice) => void;
  follow: (device: RemoteDevice) => void;
  playHere: (positionSeconds: number, isPlaying: boolean) => void;
  obey: (command: MusicCommand) => void;
  mirror: (nowPlaying: MusicNowPlaying) => void;
};

const RESTART_AFTER_SECONDS = 3;

const REPORT_EVERY_MS = 1000;

const COULD_NOT_PLAY = say('common.thatTrackWouldNotPlay');

const RADIO_RUNS_LOW_AT = 3;

const MOST_RECONNECTS = 3;

const RECONNECT_AFTER_MS = 2000;

const RECONNECTING = say('client.music.reconnectingToTheStation');

const STATION_LOST = say('client.music.theStationStoppedAnswering');

const EPISODE_LOST = say('client.music.thatEpisodeWouldNotPlay');

/**
 * Where an episode is played from: straight from where it is published where that is served
 * securely, and through the server otherwise, which a page served securely cannot reach itself.
 *
 * @param episode - The episode.
 * @returns The address to play it from.
 */
const episodeSource = (episode: PlayingEpisode): string =>
  episode.audioUrl.startsWith('https://')
    ? episode.audioUrl
    : `/api/podcasts/audio?${new URLSearchParams({ url: episode.audioUrl }).toString()}`;

/**
 * Where a station is played from: through the server, which can reach stations a page cannot.
 *
 * @param station - The station.
 * @returns Its address on the server.
 */
const stationSource = (station: LiveStation): string =>
  `/api/radio/stream?${new URLSearchParams({ url: station.streamUrl }).toString()}`;

const RADIO_SEEDS = 50;

const UP_NEXT_REPORTED = 500;

const VOLUME_SETTLES_MS = 200;

/**
 * The one music player a window has: a queue, an audio element, and the device it may be
 * controlling instead of itself.
 *
 * It lives outside any screen, so music carries on across every page — through browsing, the
 * account dialog, the admin area. Everything it touches is handed to it rather than reached for,
 * which is what lets it be driven in a test with an audio element that is not one.
 *
 * Lossless is the file as it is, and a device that cannot play a file is asked for the highest
 * encode instead; one that fails partway is asked again at that encode, where it left off, before
 * anybody is told it would not play. Where the audio can take the next track before this one ends,
 * it is given it, so an album plays through without a gap, at the loudness it will play at, and
 * told how long somebody wants one song to fade into the next. Where somebody asked for songs to
 * sit at one loudness, each plays turned down by its own gain or its album's. What it plays is reported to the server,
 * so this person's other devices can show it, and while it is controlling one of them every button
 * goes there instead. A queue handed to another device is cut to the next thousand tracks, the most a
 * command may carry, here as well as there, so neither offers a track the other cannot reach, and
 * songs added to its queue go five hundred at a time, in the order they were added.
 *
 * A radio never runs out: as it nears the end of its queue, songs like the ones in it are added to
 * the end — by the same artists, in the same genres, liked or by artists followed — never one
 * already in it.
 *
 * A live radio station plays in place of the queue, through the server, and is opened again by
 * itself a few times if its stream drops. A podcast's episode plays in place of the queue too, from
 * where somebody left it.
 *
 * @param deps - The audio element, where tracks stream from, and how to reach the server.
 * @returns The player.
 */
const createMusicPlayer = (deps: MusicPlayerDeps): MusicPlayer => {
  const { audio, streamUrl, canPlay, fetchTracks, report, command, preferences, now } = deps;
  const random = deps.random ?? Math.random;
  const reportEveryMs = deps.reportEveryMs ?? REPORT_EVERY_MS;
  const listeners = new Set<() => void>();
  const kept = preferences.read();

  let state: MusicPlayerState = {
    queue: null,
    current: null,
    isPlaying: false,
    isLoading: false,
    positionSeconds: 0,
    durationSeconds: 0,
    volume: kept.volume,
    isMuted: kept.isMuted,
    quality: kept.quality,
    playingQuality: null,
    levelling: kept.levelling,
    crossfadeSeconds: kept.crossfadeSeconds,
    problem: null,
    remote: null,
    live: null,
    episode: null,
  };

  let lastReportMs = Number.NEGATIVE_INFINITY;
  let resumeAt: number | null = null;
  let mirrored: MusicNowPlaying | null = null;
  let mirroredQueue = '';
  let volumeTimer: ReturnType<typeof setTimeout> | null = null;
  let linedUp: LinedUp | null = null;
  let reconnects = 0;

  /**
   * How loud a song plays at a volume chosen: on the perceptual curve, then levelled by its gain
   * where somebody asked for songs to sit at one loudness.
   *
   * @param level - The volume chosen.
   * @param track - The song, or nothing before one is chosen.
   * @returns What the audio is set to.
   */
  const heard = (level: number, track: MusicTrack | null): number =>
    levelledVolume(gainFor(level), track, state.levelling);

  audio.volume = heard(kept.volume, null);
  audio.muted = kept.isMuted;
  audio.crossfade?.(kept.crossfadeSeconds);

  const lineUpNext = (): void => {
    const { lineUp } = audio;

    if (lineUp === undefined) {
      return;
    }

    const moved = state.remote === null && state.queue !== null ? nextIn(state.queue, false) : null;
    const track = moved === null ? null : currentOf(moved);
    const was = linedUp;

    if (moved === null || track === null) {
      linedUp = null;
    } else {
      const quality = playableQuality(track, state.quality, canPlay);

      linedUp = {
        src: streamUrl(track.id, quality),
        queue: moved,
        quality,
        volume: heard(state.volume, track),
      };
    }

    if ((linedUp?.src ?? '') !== (was?.src ?? '') || linedUp?.volume !== was?.volume) {
      lineUp(linedUp?.src ?? '', linedUp?.volume ?? 0);
    }
  };

  const playFrom = (src: string): void => {
    linedUp = null;
    audio.src = src;
  };

  const change = (next: Partial<MusicPlayerState>): void => {
    state = { ...state, ...next };

    if (
      'queue' in next ||
      'quality' in next ||
      'remote' in next ||
      'volume' in next ||
      'levelling' in next
    ) {
      lineUpNext();
    }

    for (const listener of listeners) {
      listener();
    }
  };

  const tell = (isForced: boolean): void => {
    const at = now();

    if (!isForced && at - lastReportMs < reportEveryMs) {
      return;
    }

    lastReportMs = at;

    const { current } = state;

    report(
      current === null || state.remote !== null
        ? null
        : {
            trackId: current.id,
            title: current.title,
            artists: current.artists.map((artist) => artist.name),
            albumId: current.album.id,
            hasArtwork: current.album.hasArtwork,
            positionSeconds: Math.max(0, state.positionSeconds),
            durationSeconds: Math.max(0, state.durationSeconds || current.durationSeconds),
            isPlaying: state.isPlaying,
            volume: state.volume,
            isMuted: state.isMuted,
            quality: state.playingQuality ?? state.quality,
            from: playedFromOf(state.queue?.source ?? null, current),
            upNext:
              state.queue === null
                ? []
                : upcomingIn(state.queue)
                    .slice(0, UP_NEXT_REPORTED)
                    .map((entry) => entry.track.id),
            reportedAtMs: Math.max(0, Math.round(at)),
          },
    );
  };

  const whereTheOtherIs = (): number => {
    if (mirrored === null) {
      return 0;
    }

    const moved = mirrored.isPlaying ? (now() - mirrored.reportedAtMs) / 1000 : 0;

    return Math.min(mirrored.durationSeconds, mirrored.positionSeconds + Math.max(0, moved));
  };

  const asFarAsSent = (queue: PlayQueue): PlayQueue => ({
    ...queue,
    order: queue.order.slice(0, queue.at + MOST_TRACKS_PLAYED_REMOTELY),
  });

  const enqueueRemotely = (tracks: readonly MusicTrack[], where: 'next' | 'last'): boolean => {
    const groups = inGroupsOf(
      tracks.map((track) => track.id),
      MOST_TRACKS_QUEUED_REMOTELY,
    );

    return (where === 'next' ? groups.reverse() : groups).every((trackIds) =>
      remotely({ kind: 'enqueue', trackIds, where }),
    );
  };

  const idsOf = (queue: PlayQueue, from: number): string[] =>
    queue.order.slice(from, from + MOST_TRACKS_PLAYED_REMOTELY).flatMap((index) => {
      const track = queue.tracks[index];

      return track === undefined ? [] : [track.id];
    });

  const load = (queue: PlayQueue, positionSeconds: number, shouldPlay: boolean): void => {
    const track = currentOf(queue);

    if (track === null) {
      return;
    }

    const quality = playableQuality(track, state.quality, canPlay);

    resumeAt = positionSeconds > 0 ? positionSeconds : null;
    audio.volume = heard(state.volume, track);
    playFrom(streamUrl(track.id, quality));

    change({
      queue,
      current: track,
      playingQuality: quality,
      positionSeconds,
      durationSeconds: track.durationSeconds,
      isLoading: true,
      problem: null,
    });

    if (shouldPlay) {
      audio.play().catch(() => {
        change({ isPlaying: false, isLoading: false });
      });
    }

    tell(true);
    keepTheRadioGoing(queue);
  };

  let isToppingUp = false;

  const keepTheRadioGoing = (queue: PlayQueue): void => {
    if (
      queue.source?.kind !== 'radio' ||
      isToppingUp ||
      queue.order.length - 1 - queue.at > RADIO_RUNS_LOW_AT
    ) {
      return;
    }

    isToppingUp = true;
    void (
      deps.fetchPicks?.(queue.tracks.slice(-RADIO_SEEDS).map((track) => track.id)) ??
      Promise.resolve([])
    )
      .then((picks) => {
        const now = state.queue;

        if (now === null || now.source?.kind !== 'radio') {
          return;
        }

        const queued = new Set(now.tracks.map((track) => track.id));
        const fresh = picks.filter((track) => !queued.has(track.id));

        if (fresh.length > 0) {
          change({ queue: addToQueue(now, fresh) });
          tell(true);
        }
      })
      .finally(() => {
        isToppingUp = false;
      });
  };

  const mixIn = (queue: PlayQueue): void => {
    void (deps.fetchPicks?.(queue.tracks.map((track) => track.id)) ?? Promise.resolve([])).then(
      (picks) => {
        if (state.queue === null || !state.queue.isSmart || picks.length === 0) {
          return;
        }

        change({ queue: weavePicks(state.queue, picks) });
        tell(true);
      },
    );
  };

  const remotely = (sent: MusicCommand): boolean => {
    if (state.remote === null) {
      return false;
    }

    void command(state.remote.clientId, sent);

    return true;
  };

  audio.addEventListener('loadedmetadata', () => {
    if (resumeAt !== null) {
      audio.currentTime = resumeAt;
      resumeAt = null;
    }

    change({
      durationSeconds: Number.isFinite(audio.duration) ? audio.duration : state.durationSeconds,
    });
  });

  audio.addEventListener('timeupdate', () => {
    change({ positionSeconds: audio.currentTime });

    if (state.isPlaying) {
      tell(false);
    }
  });

  audio.addEventListener('playing', () => {
    if (state.live !== null) {
      reconnects = 0;
      change({ problem: null });
    }

    change({ isPlaying: true, isLoading: false });
    tell(true);
  });

  audio.addEventListener('pause', () => {
    change({ isPlaying: false });
    tell(true);
  });

  audio.addEventListener('waiting', () => {
    change({ isLoading: true });
  });

  audio.addEventListener('canplay', () => {
    change({ isLoading: false });
  });

  audio.addEventListener('seeked', () => {
    tell(true);
  });

  const moveOn = (): void => {
    const { queue } = state;
    const moved = queue === null ? null : nextIn(queue, false);

    if (moved === null) {
      change({ isPlaying: false, positionSeconds: 0 });
      tell(true);

      return;
    }

    load(moved, 0, true);
  };

  /**
   * Opens the station playing again after its stream dropped, a few times and a little later each
   * time, before saying it could not be played.
   *
   * @param station - The station.
   */
  const reconnect = (station: LiveStation): void => {
    if (reconnects >= MOST_RECONNECTS) {
      change({ isPlaying: false, isLoading: false, problem: STATION_LOST });

      return;
    }

    reconnects += 1;
    change({ isLoading: true, problem: RECONNECTING });
    setTimeout(() => {
      if (state.live?.key !== station.key) {
        return;
      }

      playFrom(stationSource(station));
      audio.play().catch(() => undefined);
    }, RECONNECT_AFTER_MS * reconnects);
  };

  audio.addEventListener('ended', () => {
    if (state.live !== null) {
      reconnect(state.live);

      return;
    }

    if (state.episode !== null) {
      change({ isPlaying: false, positionSeconds: state.durationSeconds });
      tell(true);

      return;
    }

    moveOn();
  });

  audio.addEventListener('advanced', () => {
    const arrived = linedUp;
    const track = arrived === null ? null : currentOf(arrived.queue);

    if (arrived === null || track === null || audio.src !== arrived.src) {
      linedUp = null;
      moveOn();

      return;
    }

    linedUp = null;
    audio.volume = arrived.volume;
    change({
      queue: arrived.queue,
      current: track,
      playingQuality: arrived.quality,
      positionSeconds: 0,
      durationSeconds: track.durationSeconds,
      problem: null,
    });
    tell(true);
  });

  audio.addEventListener('error', () => {
    if (state.live !== null) {
      reconnect(state.live);

      return;
    }

    if (state.episode !== null) {
      change({ isPlaying: false, isLoading: false, problem: EPISODE_LOST });

      return;
    }

    const { queue, playingQuality } = state;

    if (queue !== null && playingQuality === 'lossless') {
      const quality = 'high';
      const track = currentOf(queue);

      if (track !== null) {
        resumeAt = state.positionSeconds > 0 ? state.positionSeconds : null;
        playFrom(streamUrl(track.id, quality));
        change({ playingQuality: quality });
        lineUpNext();
        audio.play().catch(() => {
          change({ isPlaying: false });
        });

        return;
      }
    }

    change({ isPlaying: false, isLoading: false, problem: COULD_NOT_PLAY });
  });

  const player: MusicPlayer = {
    read: () => state,

    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },

    play: (tracks, startAt, options = {}) => {
      if (tracks.length === 0) {
        return;
      }

      if (state.live !== null || state.episode !== null) {
        change({ live: null, episode: null, problem: null });
      }

      const started = startQueue(tracks, startAt, {
        ...(options.isOrdered === undefined ? {} : { isOrdered: options.isOrdered }),
        isShuffled: options.isShuffled ?? state.queue?.isShuffled ?? false,
        repeat: state.queue?.repeat ?? 'off',
        source: options.source ?? null,
        random,
      });
      const queue = {
        ...started,
        isSmart: started.isShuffled && (state.queue?.isSmart ?? false),
      };

      if (state.remote !== null) {
        void command(state.remote.clientId, {
          kind: 'play',
          trackIds: idsOf(queue, queue.at),
          index: 0,
          positionSeconds: options.positionSeconds ?? 0,
          isPlaying: options.isPlaying ?? true,
        });
        change({ queue: asFarAsSent(queue), current: currentOf(queue) });

        return;
      }

      load(queue, options.positionSeconds ?? 0, options.isPlaying ?? true);

      if (queue.isSmart) {
        mixIn(queue);
      }
    },

    toggle: () => {
      if (state.isPlaying) {
        player.pause();
      } else {
        player.resume();
      }
    },

    pause: () => {
      if (remotely({ kind: 'pause' })) {
        return;
      }

      audio.pause();
    },

    resume: () => {
      if (remotely({ kind: 'resume' })) {
        return;
      }

      if (state.live !== null) {
        audio.play().catch(() => {
          if (state.live !== null) {
            reconnect(state.live);
          }
        });

        return;
      }

      if (state.episode !== null) {
        audio.play().catch(() => {
          change({ isPlaying: false });
        });

        return;
      }

      if (state.current === null) {
        return;
      }

      audio.play().catch(() => {
        change({ isPlaying: false });
      });
    },

    next: () => {
      if (remotely({ kind: 'next' })) {
        return;
      }

      const moved = state.queue === null ? null : nextIn(state.queue, true);

      if (moved !== null) {
        load(moved, 0, true);
      }
    },

    previous: () => {
      if (remotely({ kind: 'previous' })) {
        return;
      }

      if (state.queue === null) {
        return;
      }

      if (audio.currentTime > RESTART_AFTER_SECONDS) {
        audio.currentTime = 0;
        change({ positionSeconds: 0 });

        return;
      }

      load(previousIn(state.queue), 0, true);
    },

    seek: (seconds) => {
      const at = Math.max(0, seconds);

      if (remotely({ kind: 'seek', positionSeconds: at })) {
        return;
      }

      audio.currentTime = at;
      change({ positionSeconds: at });
    },

    setVolume: (volume) => {
      const level = Math.min(1, Math.max(0, volume));
      const { remote } = state;

      change({ volume: level, isMuted: false });

      if (remote !== null) {
        if (volumeTimer !== null) {
          clearTimeout(volumeTimer);
        }

        volumeTimer = setTimeout(() => {
          volumeTimer = null;
          void command(remote.clientId, { kind: 'volume', volume: level });
        }, VOLUME_SETTLES_MS);

        return;
      }

      audio.volume = heard(level, state.current);
      audio.muted = false;
      preferences.save({ volume: level, isMuted: false });

      if (volumeTimer !== null) {
        clearTimeout(volumeTimer);
      }

      volumeTimer = setTimeout(() => {
        volumeTimer = null;
        tell(true);
      }, VOLUME_SETTLES_MS);
    },

    toggleMute: () => {
      const isMuted = !state.isMuted;

      change({ isMuted });

      if (remotely({ kind: 'mute', isMuted })) {
        return;
      }

      audio.muted = isMuted;
      preferences.save({ isMuted });
      tell(true);
    },

    cycleShuffle: () => {
      if (state.queue === null) {
        return;
      }

      const queue = cycleShuffle(state.queue, random);

      change({ queue });
      tell(true);

      if (queue.isSmart) {
        mixIn(queue);
      }
    },

    cycleRepeat: () => {
      if (state.queue !== null) {
        change({ queue: cycleRepeat(state.queue) });
      }
    },

    playNext: (tracks) => {
      if (tracks.length > 0 && enqueueRemotely(tracks, 'next')) {
        return;
      }

      if (state.queue === null) {
        player.play(tracks, 0);

        return;
      }

      change({ queue: playNext(state.queue, tracks) });
      tell(true);
    },

    addToQueue: (tracks) => {
      if (tracks.length > 0 && enqueueRemotely(tracks, 'last')) {
        return;
      }

      if (state.queue === null) {
        player.play(tracks, 0);

        return;
      }

      change({ queue: addToQueue(state.queue, tracks) });
      tell(true);
    },

    jumpTo: (at) => {
      const { queue } = state;

      if (queue === null) {
        return;
      }

      if (at > queue.at && remotely({ kind: 'skipTo', ahead: at - queue.at })) {
        return;
      }

      load(jumpTo(queue, at), 0, true);
    },

    moveInQueue: (from, to) => {
      const { queue } = state;

      if (queue === null || state.remote !== null) {
        return;
      }

      change({ queue: moveInQueue(queue, from, to) });
      tell(true);
    },

    clearUpNext: () => {
      const { queue } = state;

      if (queue === null || state.remote !== null) {
        return;
      }

      change({ queue: clearUpNext(queue) });
      tell(true);
    },

    removeFromQueue: (at) => {
      const { queue } = state;

      if (queue === null) {
        return;
      }

      if (at > queue.at && remotely({ kind: 'unqueue', ahead: at - queue.at })) {
        change({ queue: removeFromQueue(queue, at) });

        return;
      }

      change({ queue: removeFromQueue(queue, at) });
      tell(true);
    },

    setLevelling: (levelling) => {
      preferences.save({ levelling });
      change({ levelling });

      if (state.remote === null) {
        audio.volume = heard(state.volume, state.current);
      }
    },

    setCrossfade: (seconds) => {
      const crossfadeSeconds = Math.round(Math.min(MOST_CROSSFADE_SECONDS, Math.max(0, seconds)));

      preferences.save({ crossfadeSeconds });
      change({ crossfadeSeconds });
      audio.crossfade?.(crossfadeSeconds);
    },

    setQuality: (quality) => {
      preferences.save({ quality });
      change({ quality });

      if (state.queue !== null && state.remote === null) {
        load(state.queue, audio.currentTime, state.isPlaying);
      }
    },

    stop: () => {
      if (remotely({ kind: 'stop' })) {
        return;
      }

      audio.pause();
      change({
        queue: null,
        current: null,
        live: null,
        episode: null,
        isPlaying: false,
        positionSeconds: 0,
      });
      tell(true);
    },

    playEpisode: (episode, positionSeconds) => {
      linedUp = null;
      resumeAt = positionSeconds > 0 ? positionSeconds : null;
      change({
        queue: null,
        current: null,
        live: null,
        episode,
        isLoading: true,
        problem: null,
        positionSeconds,
        durationSeconds: episode.durationSeconds ?? 0,
      });
      tell(true);
      playFrom(episodeSource(episode));
      audio.play().catch(() => {
        change({ isPlaying: false, isLoading: false });
      });
    },

    playStation: (station) => {
      linedUp = null;
      reconnects = 0;
      change({
        queue: null,
        current: null,
        episode: null,
        live: station,
        isLoading: true,
        problem: null,
        positionSeconds: 0,
        durationSeconds: 0,
      });
      tell(true);
      playFrom(stationSource(station));
      audio.play().catch(() => {
        change({ isPlaying: false, isLoading: false });
      });
    },

    leave: () => {
      mirrored = null;
      mirroredQueue = '';
      audio.pause();
      change({
        queue: null,
        current: null,
        live: null,
        episode: null,
        isPlaying: false,
        positionSeconds: 0,
        remote: null,
      });
      tell(true);
    },

    playOn: (device) => {
      const { queue, remote } = state;
      const position = remote === null ? audio.currentTime : whereTheOtherIs();

      if (queue !== null && currentOf(queue) !== null) {
        void command(device.clientId, {
          kind: 'play',
          trackIds: idsOf(queue, queue.at),
          index: 0,
          positionSeconds: position,
          isPlaying: true,
        });
      }

      if (remote !== null && remote.clientId !== device.clientId) {
        void command(remote.clientId, { kind: 'stop' });
      }

      audio.pause();
      report(null);
      mirrored = null;
      mirroredQueue = '';
      change({
        remote: device,
        isPlaying: false,
        ...(queue === null ? {} : { queue: asFarAsSent(queue) }),
      });
    },

    follow: (device) => {
      if (state.remote?.clientId === device.clientId) {
        return;
      }

      if (state.remote === null && (state.isPlaying || state.isLoading)) {
        return;
      }

      audio.pause();
      report(null);
      mirrored = null;
      mirroredQueue = '';
      change({ remote: device, isPlaying: false });
    },

    playHere: (positionSeconds, isPlaying) => {
      const { remote, queue } = state;

      if (remote !== null) {
        void command(remote.clientId, { kind: 'stop' });
      }

      mirrored = null;
      mirroredQueue = '';
      change({ remote: null });

      const here =
        queue ??
        (state.current === null
          ? null
          : startQueue([state.current], 0, { repeat: 'off', source: null, random }));

      if (here !== null) {
        load(here, positionSeconds, isPlaying);
      }
    },

    mirror: (nowPlaying) => {
      if (state.remote === null) {
        return;
      }

      mirrored = nowPlaying;
      change({
        volume: nowPlaying.volume,
        isMuted: nowPlaying.isMuted,
        isPlaying: false,
        positionSeconds: nowPlaying.positionSeconds,
        durationSeconds: nowPlaying.durationSeconds,
      });

      const ids = [nowPlaying.trackId, ...nowPlaying.upNext];
      const key = ids.join(',');

      if (key === mirroredQueue) {
        return;
      }

      const { queue: had } = state;
      const stepped =
        had === null
          ? null
          : ([nextIn(had, true), had.at > 0 ? previousIn(had) : null].find(
              (moved) => moved !== null && currentOf(moved)?.id === nowPlaying.trackId,
            ) ?? null);

      if (stepped !== null) {
        mirroredQueue = key;
        change({ queue: stepped, current: currentOf(stepped) });

        return;
      }

      mirroredQueue = key;

      void fetchTracks(ids).then((tracks) => {
        if (state.remote === null || mirroredQueue !== key || tracks.length === 0) {
          return;
        }

        const queue = startQueue(tracks, 0, {
          repeat: state.queue?.repeat ?? 'off',
          source: state.queue?.source ?? null,
          random,
        });

        change({ queue, current: currentOf(queue) });
      });
    },

    obey: (sent) => {
      if (sent.kind === 'play') {
        change({ remote: null });

        void fetchTracks(sent.trackIds).then((tracks) => {
          if (tracks.length === 0) {
            return;
          }

          load(
            startQueue(tracks, sent.index, { repeat: state.queue?.repeat ?? 'off', random }),
            sent.positionSeconds,
            sent.isPlaying,
          );
        });

        return;
      }

      if (sent.kind === 'stop') {
        audio.pause();
        report(null);
        change({ isPlaying: false });

        return;
      }

      if (sent.kind === 'volume') {
        audio.volume = heard(sent.volume, state.current);
        audio.muted = false;
        change({ volume: sent.volume, isMuted: false });
        tell(true);

        return;
      }

      if (sent.kind === 'mute') {
        audio.muted = sent.isMuted;
        change({ isMuted: sent.isMuted });
        tell(true);

        return;
      }

      if (sent.kind === 'enqueue') {
        void fetchTracks(sent.trackIds).then((tracks) => {
          const { queue } = state;

          if (tracks.length === 0) {
            return;
          }

          if (queue === null) {
            load(startQueue(tracks, 0, { random }), 0, true);

            return;
          }

          change({
            queue: sent.where === 'next' ? playNext(queue, tracks) : addToQueue(queue, tracks),
          });
          tell(true);
        });

        return;
      }

      if (sent.kind === 'skipTo' || sent.kind === 'unqueue') {
        const { queue } = state;

        if (queue === null) {
          return;
        }

        if (sent.kind === 'skipTo') {
          load(jumpTo(queue, queue.at + sent.ahead), 0, true);
        } else {
          change({ queue: removeFromQueue(queue, queue.at + sent.ahead) });
          tell(true);
        }

        return;
      }

      const local = { ...state, remote: null };

      state = local;

      if (sent.kind === 'pause') {
        player.pause();
      } else if (sent.kind === 'resume') {
        player.resume();
      } else if (sent.kind === 'next') {
        player.next();
      } else if (sent.kind === 'previous') {
        player.previous();
      } else {
        player.seek(sent.positionSeconds);
      }
    },
  };

  return player;
};

export type {
  AudioLike,
  MusicPlayer,
  MusicPlayerDeps,
  MusicPlayerState,
  PlayOptions,
  RemoteDevice,
};

export { createMusicPlayer };
