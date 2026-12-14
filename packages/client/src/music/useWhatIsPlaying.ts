import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { say } from '@ValenceI18n/say';
import type { LiveStation } from '@ValenceClient/music/LiveStation';
import type { MusicPlayerState, RemoteDevice } from '@ValenceClient/music/createMusicPlayer';
import type { AudioQuality } from '@ValenceContracts/schemas/Music';

type ShownArtist = { id: string | null; name: string };

type WhatIsPlaying = {
  trackId: string;
  title: string;
  artists: ShownArtist[];
  albumId: string;
  albumTitle: string | null;
  hasArtwork: boolean;
  releaseGroupId?: string | null;
  artistPictureUrl?: string | null;
  positionSeconds: number;
  durationSeconds: number;
  isPlaying: boolean;
  isLoading: boolean;
  volume: number;
  quality?: AudioQuality | null;
  remote: RemoteDevice | null;
  live?: { station: LiveStation; artworkUrl: string | null; how: string | null } | null;
  artworkUrl?: string | null;
  isEpisode?: boolean;
};

const TICK_MS = 500;

/**
 * What the player bar should show: the song this device is playing, or — while this device is
 * controlling another — the song that one says it is playing, moved on by however long it has been
 * since it said so, so the bar keeps time without asking every second. A live radio station shows
 * as the song it says is on, by the station, with its logo for a cover; a podcast's episode as itself,
 * by its show, with its artwork.
 *
 * @param state - What this device's player is doing.
 * @param now - The time, for moving a report on.
 * @returns What is playing, or nothing.
 */
const useWhatIsPlaying = (
  state: MusicPlayerState,
  now: () => number = Date.now,
): WhatIsPlaying | null => {
  const { remote, current, live, episode } = state;
  const devices = useQuery({ ...musicQueries.devices(), enabled: remote !== null });
  const liveTitle = useQuery(radioQueries.nowPlaying(live?.streamUrl ?? null));
  const [, setTick] = useState(0);
  const reported =
    remote === null
      ? null
      : (devices.data?.find((device) => device.clientId === remote.clientId)?.nowPlaying ?? null);
  const isRemotePlaying = reported?.isPlaying === true;

  useEffect(() => {
    if (!isRemotePlaying) {
      return;
    }

    const timer = setInterval(() => {
      setTick((tick) => tick + 1);
    }, TICK_MS);

    return () => {
      clearInterval(timer);
    };
  }, [isRemotePlaying]);

  if (episode !== null) {
    return {
      trackId: `episode:${episode.key}`,
      title: episode.title,
      artists: [{ id: null, name: episode.showTitle }],
      albumId: '',
      albumTitle: episode.showTitle,
      hasArtwork: false,
      positionSeconds: state.positionSeconds,
      durationSeconds: state.durationSeconds,
      isPlaying: state.isPlaying,
      isLoading: state.isLoading,
      volume: state.volume,
      quality: null,
      remote: null,
      artworkUrl: episode.artworkUrl,
      isEpisode: true,
    };
  }

  if (live !== null) {
    const title = liveTitle.data ?? null;

    return {
      trackId: `live:${live.key}`,
      title: title ?? live.name,
      artists: [{ id: null, name: title === null ? say('client.music.liveRadio') : live.name }],
      albumId: '',
      albumTitle: live.name,
      hasArtwork: false,
      positionSeconds: 0,
      durationSeconds: 0,
      isPlaying: state.isPlaying,
      isLoading: state.isLoading,
      volume: state.volume,
      quality: null,
      remote: null,
      artworkUrl: live.logoUrl,
      live: {
        station: live,
        artworkUrl: live.logoUrl,
        how:
          [live.codec, live.bitrate === null ? null : `${live.bitrate.toString()} kbps`]
            .filter((part) => part !== null && part !== '')
            .join(' · ') || null,
      },
    };
  }

  if (remote !== null) {
    if (reported === null) {
      return current === null
        ? null
        : {
            trackId: current.id,
            title: current.title,
            artists: current.artists,
            albumId: current.album.id,
            albumTitle: current.album.title,
            hasArtwork: current.album.hasArtwork,
            releaseGroupId: current.album.releaseGroupId,
            artistPictureUrl: current.artists[0]?.pictureUrl ?? null,
            positionSeconds: 0,
            durationSeconds: current.durationSeconds,
            isPlaying: false,
            isLoading: true,
            volume: state.volume,
            quality: null,
            remote,
          };
    }

    const moved = reported.isPlaying ? (now() - reported.reportedAtMs) / 1000 : 0;

    return {
      trackId: reported.trackId,
      title: reported.title,
      artists: reported.artists.map((name) => ({ id: null, name })),
      albumId: reported.albumId,
      albumTitle: null,
      hasArtwork: reported.hasArtwork,
      positionSeconds: Math.min(
        reported.durationSeconds,
        reported.positionSeconds + Math.max(0, moved),
      ),
      durationSeconds: reported.durationSeconds,
      isPlaying: reported.isPlaying,
      isLoading: false,
      volume: state.volume,
      quality: reported.quality,
      remote,
    };
  }

  return current === null
    ? null
    : {
        trackId: current.id,
        title: current.title,
        artists: current.artists,
        albumId: current.album.id,
        albumTitle: current.album.title,
        hasArtwork: current.album.hasArtwork,
        releaseGroupId: current.album.releaseGroupId,
        artistPictureUrl: current.artists[0]?.pictureUrl ?? null,
        positionSeconds: state.positionSeconds,
        durationSeconds: state.durationSeconds || current.durationSeconds,
        isPlaying: state.isPlaying,
        isLoading: state.isLoading,
        volume: state.volume,
        quality: state.playingQuality ?? state.quality,
        remote: null,
      };
};

export type { WhatIsPlaying };

export { useWhatIsPlaying };
