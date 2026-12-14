import { describe, expect, it, vi } from 'vitest';
import { gainFor } from '@ValenceCore/functions/gainFor';
import { createMusicPlayer } from '@ValenceClient/music/createMusicPlayer';
import type { AudioLike, MusicPlayerDeps } from '@ValenceClient/music/createMusicPlayer';
import type { MusicPreferences } from '@ValenceClient/music/musicPreferences';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';

const track = (n: number, codec = 'flac'): MusicTrack => ({
  id: `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`,
  libraryId: '00000000-0000-4000-8000-00000000f1f1',
  title: `Track ${n.toString()}`,
  artists: [{ id: '00000000-0000-4000-8000-00000000a7a7', name: 'Sleep Token', pictureUrl: null }],
  album: {
    id: '00000000-0000-4000-8000-00000000a1b1',
    title: 'Album',
    hasArtwork: true,
    releaseGroupId: null,
  },
  discNumber: null,
  trackNumber: n,
  durationSeconds: 200,
  codec,
  isLossless: true,
  isExplicit: false,
  bitDepth: 16,
  sampleRate: 44_100,
  bitrateKbps: 900,
  hasLyrics: false,
  videoKey: null,
  isFavourite: false,
  loudness: null,
});

const THREE = [1, 2, 3].map((n) => track(n));

const fakeAudio = () => {
  const handlers = new Map<string, (() => void)[]>();

  const fire = (type: string): void => {
    for (const handler of handlers.get(type) ?? []) {
      handler();
    }
  };

  const audio: AudioLike & { play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn> } = {
    src: '',
    currentTime: 0,
    duration: Number.NaN,
    volume: 1,
    muted: false,
    paused: true,
    play: vi.fn(() => {
      audio.paused = false;
      fire('playing');

      return Promise.resolve();
    }),
    pause: vi.fn(() => {
      audio.paused = true;
      fire('pause');
    }),
    addEventListener: (type, listener) => {
      handlers.set(type, [...(handlers.get(type) ?? []), listener]);
    },
  };

  return { audio, fire };
};

const upNextOf = (queue: { tracks: MusicTrack[]; order: number[]; at: number } | null) =>
  queue === null ? [] : queue.order.slice(queue.at).map((index) => queue.tracks[index]);

const build = (overrides: Partial<MusicPlayerDeps> = {}, kept: Partial<MusicPreferences> = {}) => {
  const { audio, fire } = fakeAudio();
  const saved: Partial<MusicPreferences>[] = [];

  const deps: MusicPlayerDeps = {
    audio,
    streamUrl: (trackId, quality) => `/stream/${trackId}?quality=${quality}`,
    canPlay: () => true,
    fetchTracks: (ids) => Promise.resolve(THREE.filter((one) => ids.includes(one.id))),
    report: vi.fn(),
    command: vi.fn(() => Promise.resolve(true)),
    preferences: {
      read: () => ({
        quality: 'lossless',
        volume: 0.8,
        isMuted: false,
        levelling: 'off',
        crossfadeSeconds: 0,
        ...kept,
      }),
      save: (change) => {
        saved.push(change);
      },
    },
    now: () => 1000,
    random: () => 0.3,
    ...overrides,
  };

  return { player: createMusicPlayer(deps), audio, fire, deps, saved };
};

describe('createMusicPlayer', () => {
  it('plays the track pressed, as the file it is', () => {
    const { player, audio } = build();

    player.play(THREE, 1);

    expect(audio.src).toBe(`/stream/${THREE[1]?.id ?? ''}?quality=lossless`);
    expect(audio.play).toHaveBeenCalled();
    expect(player.read()).toMatchObject({ isPlaying: true, current: THREE[1] });
  });

  it('changes the order of what is still to come, leaving the song playing where it is', () => {
    const { player } = build();

    player.play(THREE, 0);
    player.moveInQueue(2, 1);

    expect(player.read().current).toBe(THREE[0]);
    expect(player.read().queue?.order).toEqual([0, 2, 1]);
  });

  it('lets go of everything still to come, keeping the song playing', () => {
    const { player } = build();

    player.play(THREE, 1);
    player.clearUpNext();

    expect(player.read().current).toBe(THREE[1]);
    expect(player.read().queue?.order).toEqual([0, 1]);
  });

  it('asks for the highest encode where this device cannot play the file', () => {
    const { player, audio } = build({ canPlay: () => false });

    player.play([track(1, 'alac')], 0);

    expect(audio.src).toContain('quality=high');
    expect(player.read().playingQuality).toBe('high');
  });

  it('turns each song down by its own gain where songs are levelled', () => {
    const loud = {
      ...track(1),
      loudness: { trackGainDb: -6, trackPeak: 1, albumGainDb: -3, albumPeak: 1 },
    };
    const { player, audio } = build({}, { levelling: 'track' });

    player.play([loud], 0);

    expect(audio.volume).toBeCloseTo(gainFor(0.8) * 0.501, 3);
  });

  it('plays every song at the volume chosen where levelling is off', () => {
    const loud = {
      ...track(1),
      loudness: { trackGainDb: -6, trackPeak: 1, albumGainDb: -3, albumPeak: 1 },
    };
    const { player, audio } = build();

    player.play([loud], 0);

    expect(audio.volume).toBe(gainFor(0.8));
  });

  it('levels the song playing at once when levelling is turned on, and remembers it', () => {
    const loud = {
      ...track(1),
      loudness: { trackGainDb: -6, trackPeak: 1, albumGainDb: -3, albumPeak: 1 },
    };
    const { player, audio, saved } = build();

    player.play([loud], 0);
    player.setLevelling('album');

    expect(audio.volume).toBeCloseTo(gainFor(0.8) * 0.708, 3);
    expect(player.read().levelling).toBe('album');
    expect(saved).toContainEqual({ levelling: 'album' });
  });

  it('lines up the next song at the loudness it will play at', () => {
    const quiet = {
      ...track(2),
      loudness: { trackGainDb: -6, trackPeak: 1, albumGainDb: null, albumPeak: null },
    };
    const { player, audio } = build({}, { levelling: 'track' });
    const lineUp = vi.fn();

    audio.lineUp = lineUp;
    player.play([track(1), quiet], 0);

    expect(lineUp).toHaveBeenLastCalledWith(expect.any(String), gainFor(0.8) * 10 ** (-6 / 20));
  });

  it('plays the song it moved on to at that song’s own loudness', () => {
    const quiet = {
      ...track(2),
      loudness: { trackGainDb: -6, trackPeak: 1, albumGainDb: null, albumPeak: null },
    };
    const { player, audio, fire } = build({}, { levelling: 'track' });

    audio.lineUp = vi.fn();
    player.play([track(1), quiet], 0);
    audio.src = `/stream/${quiet.id}?quality=lossless`;
    fire('advanced');

    expect(audio.volume).toBeCloseTo(gainFor(0.8) * 0.501, 3);
  });

  it('tells the audio how long to fade one song into the next, and remembers it', () => {
    const { player, audio, saved } = build();
    const crossfade = vi.fn();

    audio.crossfade = crossfade;
    player.setCrossfade(6);

    expect(crossfade).toHaveBeenCalledWith(6);
    expect(player.read().crossfadeSeconds).toBe(6);
    expect(saved).toContainEqual({ crossfadeSeconds: 6 });
  });

  it('keeps a crossfade to whole seconds within what is offered', () => {
    const { player } = build();

    player.setCrossfade(40);

    expect(player.read().crossfadeSeconds).toBe(12);

    player.setCrossfade(-3);

    expect(player.read().crossfadeSeconds).toBe(0);
  });

  it('tells the audio the crossfade kept from before, as it starts', () => {
    const crossfade = vi.fn();
    const { audio } = fakeAudio();

    audio.crossfade = crossfade;
    build({ audio }, { crossfadeSeconds: 4 });

    expect(crossfade).toHaveBeenCalledWith(4);
  });

  it('plays the next track when one ends', () => {
    const { player, audio, fire } = build();

    player.play(THREE, 0);
    fire('ended');

    expect(audio.src).toContain(THREE[1]?.id ?? 'missing');
  });

  it('lines up the next track behind the one playing, where the audio can take it', () => {
    const { player, audio } = build();
    const lineUp = vi.fn();

    audio.lineUp = lineUp;
    player.play(THREE, 0);

    expect(lineUp).toHaveBeenLastCalledWith(
      `/stream/${THREE[1]?.id ?? ''}?quality=lossless`,
      gainFor(0.8),
    );
  });

  it('runs on into the track lined up without loading it again, and lines up the one after', () => {
    const { player, audio, fire } = build();
    const lineUp = vi.fn();

    audio.lineUp = lineUp;
    player.play(THREE, 0);

    const next = `/stream/${THREE[1]?.id ?? ''}?quality=lossless`;

    audio.src = next;
    fire('advanced');

    expect(audio.src).toBe(next);
    expect(player.read()).toMatchObject({ current: THREE[1], positionSeconds: 0 });
    expect(lineUp).toHaveBeenLastCalledWith(
      `/stream/${THREE[2]?.id ?? ''}?quality=lossless`,
      gainFor(0.8),
    );
  });

  it('puts on the track that is next where the audio ran into one lined up before a change', () => {
    const { player, audio, fire } = build();
    const lineUp = vi.fn();
    const added = track(4);

    audio.lineUp = lineUp;
    player.play(THREE, 0);
    player.playNext([added]);
    audio.src = `/stream/${THREE[1]?.id ?? ''}?quality=lossless`;
    fire('advanced');

    expect(player.read().current).toBe(added);
    expect(audio.src).toBe(`/stream/${added.id}?quality=lossless`);
  });

  it('lines up again when what comes next changes', () => {
    const { player, audio } = build();
    const lineUp = vi.fn();
    const added = track(4);

    audio.lineUp = lineUp;
    player.play(THREE, 0);
    player.playNext([added]);

    expect(lineUp).toHaveBeenLastCalledWith(`/stream/${added.id}?quality=lossless`, gainFor(0.8));
  });

  it('lines up nothing behind the last track', () => {
    const { player, audio, fire } = build();
    const lineUp = vi.fn();

    audio.lineUp = lineUp;
    player.play(THREE, 1);
    audio.src = `/stream/${THREE[2]?.id ?? ''}?quality=lossless`;
    fire('advanced');

    expect(player.read().current).toBe(THREE[2]);
    expect(lineUp).toHaveBeenCalledTimes(1);
  });

  it('takes back what was lined up once it is no longer next', () => {
    const { player, audio } = build();
    const lineUp = vi.fn();

    audio.lineUp = lineUp;
    player.play(THREE, 1);
    player.removeFromQueue(2);

    expect(lineUp).toHaveBeenLastCalledWith('', 0);
  });

  it('stops at the end of the queue', () => {
    const { player, fire } = build();

    player.play(THREE, 2);
    fire('ended');

    expect(player.read().isPlaying).toBe(false);
  });

  it('starts the song again on previous once it is a few seconds in', () => {
    const { player, audio } = build();

    player.play(THREE, 1);
    audio.currentTime = 30;
    player.previous();

    expect(audio.currentTime).toBe(0);
    expect(player.read().current).toBe(THREE[1]);
  });

  it('goes back a track on previous near the start of a song', () => {
    const { player, audio } = build();

    player.play(THREE, 1);
    audio.currentTime = 1;
    player.previous();

    expect(player.read().current).toBe(THREE[0]);
  });

  it('skips on next', () => {
    const { player } = build();

    player.play(THREE, 0);
    player.next();

    expect(player.read().current).toBe(THREE[1]);
  });

  it('pauses and resumes', () => {
    const { player, audio } = build();

    player.play(THREE, 0);
    player.toggle();

    expect(audio.pause).toHaveBeenCalled();
    expect(player.read().isPlaying).toBe(false);

    player.toggle();

    expect(player.read().isPlaying).toBe(true);
  });

  it('seeks where it is told', () => {
    const { player, audio } = build();

    player.play(THREE, 0);
    player.seek(42);

    expect(audio.currentTime).toBe(42);
    expect(player.read().positionSeconds).toBe(42);
  });

  it('keeps the volume on this device', () => {
    const { player, audio, saved } = build();

    player.setVolume(0.4);

    expect(audio.volume).toBeCloseTo(gainFor(0.4));
    expect(saved).toContainEqual({ volume: 0.4, isMuted: false });
  });

  it('starts at the volume this device last used', () => {
    const { audio } = build({}, { volume: 0.25, isMuted: true });

    expect(audio.volume).toBeCloseTo(gainFor(0.25));
    expect(audio.muted).toBe(true);
  });

  it('plays the same track again at a new quality, where it had got to', () => {
    const { player, audio, fire } = build();

    player.play(THREE, 0);
    audio.currentTime = 50;
    player.setQuality('low');
    fire('loadedmetadata');

    expect(audio.src).toContain('quality=low');
    expect(audio.currentTime).toBe(50);
  });

  it('tries the highest encode where the file fails partway, before giving up', () => {
    const { player, audio, fire } = build();

    player.play(THREE, 0);
    fire('error');

    expect(audio.src).toContain('quality=high');
    expect(player.read().problem).toBeNull();

    fire('error');

    expect(player.read().problem).not.toBeNull();
  });

  it('says what it is playing, so this person’s other devices can show it', () => {
    const { player, deps } = build();

    player.play(THREE, 0);

    expect(deps.report).toHaveBeenCalledWith(
      expect.objectContaining({
        trackId: THREE[0]?.id,
        title: 'Track 1',
        artists: ['Sleep Token'],
      }),
    );
  });

  it('says what plays next alongside what is playing', () => {
    const { player, deps } = build();

    player.play(THREE, 0);

    expect(deps.report).toHaveBeenCalledWith(
      expect.objectContaining({ upNext: [THREE[1]?.id, THREE[2]?.id], isMuted: false }),
    );
  });

  it('says where what is playing was started from, and nowhere for the whole library', () => {
    const { player, deps } = build();

    player.play(THREE, 0, { source: { kind: 'playlist', id: 'p1', name: 'Road trip' } });

    expect(deps.report).toHaveBeenLastCalledWith(
      expect.objectContaining({ from: { kind: 'playlist', id: 'p1' } }),
    );

    player.play(THREE, 0, { source: { kind: 'tracks', id: null, name: 'Songs' } });

    expect(deps.report).toHaveBeenLastCalledWith(expect.objectContaining({ from: null }));
  });

  it('says it has stopped when told to stop', () => {
    const { player, deps } = build();

    player.play(THREE, 0);
    player.stop();

    expect(deps.report).toHaveBeenLastCalledWith(null);
    expect(player.read().queue).toBeNull();
  });

  describe('playing on another device', () => {
    it('hands what is left of the queue over, from where it had got to, and goes quiet here', () => {
      const { player, audio, deps } = build();

      player.play(THREE, 1);
      audio.currentTime = 12;
      player.playOn({ clientId: 'phone', label: 'iPhone' });

      expect(deps.command).toHaveBeenCalledWith('phone', {
        kind: 'play',
        trackIds: [THREE[1]?.id, THREE[2]?.id],
        index: 0,
        positionSeconds: 12,
        isPlaying: true,
      });
      expect(audio.pause).toHaveBeenCalled();
      expect(player.read().remote).toEqual({ clientId: 'phone', label: 'iPhone' });
    });

    it('sends every button to the other device while controlling it', () => {
      const { player, audio, deps } = build();

      player.play(THREE, 0);
      player.playOn({ clientId: 'phone', label: 'iPhone' });
      audio.play.mockClear();
      player.next();
      player.seek(30);

      expect(deps.command).toHaveBeenCalledWith('phone', { kind: 'next' });
      expect(deps.command).toHaveBeenCalledWith('phone', { kind: 'seek', positionSeconds: 30 });
      expect(audio.play).not.toHaveBeenCalled();
    });

    it('takes playback back, stopping the other device', () => {
      const { player, audio, deps, fire } = build();

      player.play(THREE, 0);
      player.playOn({ clientId: 'phone', label: 'iPhone' });
      player.playHere(64, true);
      fire('loadedmetadata');

      expect(deps.command).toHaveBeenLastCalledWith('phone', { kind: 'stop' });
      expect(player.read().remote).toBeNull();
      expect(audio.currentTime).toBe(64);
    });
  });

  describe('leaving', () => {
    it('stops playing here and forgets the queue', () => {
      const { player, audio, deps } = build();

      player.play(THREE, 0);
      player.leave();

      expect(audio.pause).toHaveBeenCalled();
      expect(deps.report).toHaveBeenLastCalledWith(null);
      expect(player.read()).toMatchObject({
        queue: null,
        current: null,
        isPlaying: false,
        positionSeconds: 0,
      });
    });

    it('lets go of the device it controls without telling it to stop', () => {
      const { player, deps } = build();

      player.play(THREE, 0);
      player.playOn({ clientId: 'phone', label: 'iPhone' });
      vi.mocked(deps.command).mockClear();
      player.leave();

      expect(deps.command).not.toHaveBeenCalled();
      expect(player.read().remote).toBeNull();
      expect(player.read().queue).toBeNull();
    });
  });

  describe('keeping in step with the device it controls', () => {
    const reportFrom = (overrides = {}) => ({
      trackId: THREE[1]?.id ?? '',
      title: 'Track 2',
      artists: ['Sleep Token'],
      albumId: THREE[1]?.album.id ?? '',
      hasArtwork: true,
      positionSeconds: 30,
      durationSeconds: 200,
      isPlaying: true,
      volume: 0.35,
      isMuted: false,
      quality: 'lossless' as const,
      upNext: [THREE[2]?.id ?? ''],
      from: null,
      reportedAtMs: 1000,
      ...overrides,
    });

    const controlling = () => {
      const built = build();

      built.player.play(THREE, 0);
      built.player.playOn({ clientId: 'phone', label: 'iPhone' });

      return built;
    };

    it('follows the other device on to its next song, and what comes after', async () => {
      const { player } = controlling();

      player.mirror(reportFrom());

      await vi.waitFor(
        () => {
          expect(player.read().current).toBe(THREE[1]);
        },
        { timeout: 5_000 },
      );
      expect(upNextOf(player.read().queue)).toEqual([THREE[1], THREE[2]]);
    });

    it('steps along its own queue where the other device moved one song, asking for nothing', () => {
      const fetchTracks = vi.fn(() => Promise.resolve(THREE));
      const { player } = build({ fetchTracks });

      player.play(THREE, 0);
      player.playOn({ clientId: 'phone', label: 'iPhone' });
      player.mirror(reportFrom());

      expect(player.read().current).toBe(THREE[1]);
      expect(fetchTracks).not.toHaveBeenCalled();

      player.mirror(reportFrom({ trackId: THREE[0]?.id ?? '', upNext: [THREE[1]?.id ?? ''] }));

      expect(player.read().current).toBe(THREE[0]);
      expect(fetchTracks).not.toHaveBeenCalled();
    });

    it('takes on the other device’s volume and mute', () => {
      const { player } = controlling();

      player.mirror(reportFrom({ volume: 0.2, isMuted: true }));

      expect(player.read()).toMatchObject({ volume: 0.2, isMuted: true });
    });

    it('ignores a report once it is playing here again', () => {
      const { player } = build();

      player.mirror(reportFrom({ volume: 0.1 }));

      expect(player.read().volume).toBe(0.8);
    });

    it('starts the other device on the song pressed, not the top of the list', () => {
      const { player, deps } = controlling();

      player.play(THREE, 2);

      expect(deps.command).toHaveBeenLastCalledWith('phone', {
        kind: 'play',
        trackIds: [THREE[2]?.id],
        index: 0,
        positionSeconds: 0,
        isPlaying: true,
      });
    });

    it('hands the other device the next thousand of a long queue, and keeps no more here', () => {
      const { player, deps } = controlling();
      const many = Array.from({ length: 1200 }, (_, at) => track(at));

      player.play(many, 0);

      expect(deps.command).toHaveBeenCalledWith('phone', {
        kind: 'play',
        trackIds: many.slice(0, 1000).map((one) => one.id),
        index: 0,
        positionSeconds: 0,
        isPlaying: true,
      });
      expect(player.read().queue?.order).toHaveLength(1000);
    });

    it('adds a long run of songs to the other device in groups, keeping their order', () => {
      const { player, deps } = controlling();
      const many = Array.from({ length: 1200 }, (_, at) => track(at));
      const idsOf = (from: number, to: number) => many.slice(from, to).map((one) => one.id);

      player.addToQueue(many);
      player.playNext(many);

      const enqueued = vi
        .mocked(deps.command)
        .mock.calls.flatMap(([, sent]) =>
          sent.kind === 'enqueue' ? [{ where: sent.where, trackIds: sent.trackIds }] : [],
        );

      expect(enqueued).toEqual([
        { where: 'last', trackIds: idsOf(0, 500) },
        { where: 'last', trackIds: idsOf(500, 1000) },
        { where: 'last', trackIds: idsOf(1000, 1200) },
        { where: 'next', trackIds: idsOf(1000, 1200) },
        { where: 'next', trackIds: idsOf(500, 1000) },
        { where: 'next', trackIds: idsOf(0, 500) },
      ]);
    });

    it('shows a volume change straight away and sends it once the slider settles', () => {
      vi.useFakeTimers();

      try {
        const { player, deps } = controlling();

        player.setVolume(0.6);
        player.setVolume(0.4);

        expect(player.read().volume).toBe(0.4);
        expect(deps.command).not.toHaveBeenCalledWith(
          'phone',
          expect.objectContaining({ kind: 'volume' }),
        );

        vi.advanceTimersByTime(250);

        expect(deps.command).toHaveBeenCalledWith('phone', { kind: 'volume', volume: 0.4 });
        expect(deps.command).not.toHaveBeenCalledWith('phone', { kind: 'volume', volume: 0.6 });
      } finally {
        vi.useRealTimers();
      }
    });

    it('mutes the other device, not this one', () => {
      const { player, deps, audio } = controlling();

      player.toggleMute();

      expect(deps.command).toHaveBeenCalledWith('phone', { kind: 'mute', isMuted: true });
      expect(audio.muted).toBe(false);
    });

    it('queues songs on the other device', () => {
      const { player, deps } = controlling();

      player.playNext([THREE[0] ?? THREE[1] ?? track(9)]);
      player.addToQueue([track(9)]);

      expect(deps.command).toHaveBeenCalledWith('phone', {
        kind: 'enqueue',
        trackIds: [THREE[0]?.id],
        where: 'next',
      });
      expect(deps.command).toHaveBeenCalledWith('phone', {
        kind: 'enqueue',
        trackIds: [track(9).id],
        where: 'last',
      });
    });

    it('skips ahead and takes songs out of the other device’s queue by how far ahead they are', () => {
      const { player, deps } = controlling();

      player.jumpTo(2);
      player.removeFromQueue(1);

      expect(deps.command).toHaveBeenCalledWith('phone', { kind: 'skipTo', ahead: 2 });
      expect(deps.command).toHaveBeenCalledWith('phone', { kind: 'unqueue', ahead: 1 });
    });

    it('hands on from where the other device had got to, and stops it', async () => {
      const { player, deps } = controlling();

      player.mirror(reportFrom({ positionSeconds: 30, reportedAtMs: 1000, isPlaying: false }));

      await vi.waitFor(
        () => {
          expect(player.read().current).toBe(THREE[1]);
        },
        { timeout: 5_000 },
      );

      player.playOn({ clientId: 'tv', label: 'Living room' });

      expect(deps.command).toHaveBeenCalledWith('tv', {
        kind: 'play',
        trackIds: [THREE[1]?.id, THREE[2]?.id],
        index: 0,
        positionSeconds: 30,
        isPlaying: true,
      });
      expect(deps.command).toHaveBeenCalledWith('phone', { kind: 'stop' });
    });
  });

  describe('following another device that starts playing', () => {
    it('follows a device while nothing plays here, withdrawing what it said it was playing', () => {
      const { player, deps } = build();

      player.follow({ clientId: 'phone', label: 'iPhone' });

      expect(player.read().remote).toEqual({ clientId: 'phone', label: 'iPhone' });
      expect(deps.report).toHaveBeenLastCalledWith(null);
    });

    it('does not follow while its own music plays or loads', () => {
      const { player } = build();

      player.play(THREE, 0);
      player.follow({ clientId: 'phone', label: 'iPhone' });

      expect(player.read().remote).toBeNull();
    });

    it('moves on to whichever device starts next, while following one', () => {
      const { player } = build();

      player.follow({ clientId: 'phone', label: 'iPhone' });
      player.follow({ clientId: 'tv', label: 'Living room' });

      expect(player.read().remote).toEqual({ clientId: 'tv', label: 'Living room' });
    });

    it('lets go of everything once the device it follows has gone', () => {
      const { player } = build();

      player.play(THREE, 0);
      player.playOn({ clientId: 'phone', label: 'iPhone' });
      player.leave();

      expect(player.read()).toMatchObject({ remote: null, current: null, queue: null });
    });

    it('plays here the song showing, even with no queue of its own', () => {
      const { player, audio } = build();

      player.follow({ clientId: 'phone', label: 'iPhone' });
      player.mirror({
        trackId: THREE[1]?.id ?? '',
        title: 'Track 2',
        artists: ['Sleep Token'],
        albumId: THREE[1]?.album.id ?? '',
        hasArtwork: true,
        positionSeconds: 30,
        durationSeconds: 200,
        isPlaying: true,
        volume: 0.35,
        isMuted: false,
        quality: 'lossless',
        upNext: [],
        from: null,
        reportedAtMs: 1000,
      });

      return vi
        .waitFor(() => {
          expect(player.read().current).toBe(THREE[1]);
        })
        .then(() => {
          player.playHere(30, true);

          expect(player.read().remote).toBeNull();
          expect(audio.src).toContain(THREE[1]?.id ?? 'missing');
        });
    });
  });

  describe('being told what to do by another device', () => {
    it('plays what it is handed, from where it was', async () => {
      const { player, audio, fire } = build();

      player.obey({
        kind: 'play',
        trackIds: [THREE[2]?.id ?? ''],
        index: 0,
        positionSeconds: 9,
        isPlaying: true,
      });

      await vi.waitFor(
        () => {
          expect(player.read().current).toBe(THREE[2]);
        },
        { timeout: 5_000 },
      );
      fire('loadedmetadata');

      expect(audio.currentTime).toBe(9);
    });

    it('pauses, skips and seeks when told to', () => {
      const { player, audio } = build();

      player.play(THREE, 0);
      player.obey({ kind: 'pause' });

      expect(player.read().isPlaying).toBe(false);

      player.obey({ kind: 'next' });

      expect(player.read().current).toBe(THREE[1]);

      player.obey({ kind: 'seek', positionSeconds: 20 });

      expect(audio.currentTime).toBe(20);
    });

    it('mutes and sets its volume when told to, and says so', () => {
      const { player, audio, deps } = build();

      player.play(THREE, 0);
      player.obey({ kind: 'mute', isMuted: true });

      expect(audio.muted).toBe(true);

      player.obey({ kind: 'volume', volume: 0.3 });

      expect(audio.volume).toBeCloseTo(gainFor(0.3));
      expect(deps.report).toHaveBeenLastCalledWith(
        expect.objectContaining({ volume: 0.3, isMuted: false }),
      );
    });

    it('queues what it is sent, next or last', async () => {
      const { player } = build();

      player.play([THREE[0] ?? track(1)], 0);
      player.obey({ kind: 'enqueue', trackIds: [THREE[2]?.id ?? ''], where: 'next' });

      await vi.waitFor(
        () => {
          expect(player.read().queue?.tracks).toHaveLength(2);
        },
        { timeout: 5_000 },
      );
    });

    it('skips ahead and takes songs out when told to', () => {
      const { player } = build();

      player.play(THREE, 0);
      player.obey({ kind: 'unqueue', ahead: 1 });

      expect(player.read().queue?.order).toEqual([0, 2]);

      player.obey({ kind: 'skipTo', ahead: 1 });

      expect(player.read().current).toBe(THREE[2]);
    });

    it('stops when another device takes the music, keeping its song showing till it follows', () => {
      const { player, deps } = build();

      player.play(THREE, 0);
      player.obey({ kind: 'stop' });

      expect(player.read().isPlaying).toBe(false);
      expect(player.read().current).toBe(THREE[0]);
      expect(deps.report).toHaveBeenLastCalledWith(null);
    });
  });

  it('tells whoever is listening that something changed', () => {
    const { player } = build();
    const listener = vi.fn();

    player.subscribe(listener);
    player.play(THREE, 0);

    expect(listener).toHaveBeenCalled();
  });

  it('goes round the shuffle settings, and mixes songs in on smart shuffle', async () => {
    const pick = track(9);
    const fetchPicks = vi.fn(() => Promise.resolve([pick]));
    const { player } = build({ fetchPicks });

    player.play([...THREE, track(4), track(5)], 0);
    player.cycleShuffle();

    expect(player.read().queue?.isShuffled).toBe(true);
    expect(fetchPicks).not.toHaveBeenCalled();

    player.cycleShuffle();

    expect(player.read().queue?.isSmart).toBe(true);

    await vi.waitFor(
      () => {
        expect(player.read().queue?.picks).toEqual([pick.id]);
      },
      { timeout: 5_000 },
    );

    player.cycleShuffle();

    expect(player.read().queue).toMatchObject({ isShuffled: false, isSmart: false, picks: [] });
  });

  it('keeps smart shuffle on for the next thing played, and mixes into that too', async () => {
    const fetchPicks = vi.fn(() => Promise.resolve([track(9)]));
    const { player } = build({ fetchPicks });

    player.play([...THREE, track(4), track(5)], 0);
    player.cycleShuffle();
    player.cycleShuffle();
    player.play(THREE, 0);

    expect(player.read().queue?.isSmart).toBe(true);

    await vi.waitFor(
      () => {
        expect(fetchPicks).toHaveBeenCalledTimes(2);
      },
      { timeout: 5_000 },
    );
  });

  it('does nothing to the shuffle with nothing queued', () => {
    const { player } = build();

    player.cycleShuffle();

    expect(player.read().queue).toBeNull();
  });

  it('mixes nothing in where nothing comes back', async () => {
    const fetchPicks = vi.fn(() => Promise.resolve([]));
    const { player } = build({ fetchPicks });

    player.play([...THREE, track(4), track(5)], 0);
    player.cycleShuffle();
    player.cycleShuffle();

    await vi.waitFor(
      () => {
        expect(fetchPicks).toHaveBeenCalled();
      },
      { timeout: 5_000 },
    );

    expect(player.read().queue?.picks).toEqual([]);
  });
});
