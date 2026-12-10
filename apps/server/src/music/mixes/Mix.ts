type MixKind =
  | 'daily'
  | 'onRepeat'
  | 'rediscover'
  | 'station'
  | 'genre'
  | 'decade'
  | 'newToYou'
  | 'deepCuts'
  | 'newReleases'
  | 'radio'
  | 'genreDiscovery'
  | 'throwback'
  | 'mood'
  | 'blend'
  | 'bestOf'
  | 'unplayed';

type MixFace = {
  id: string;
  name: string;
  albumId: string | null;
  pictureUrl?: string | null;
};

type SuggestedSong = {
  title: string;
  artist: string;
  album: string | null;
  coverUrl: string | null;
  before: number;
};

type Mix = {
  id: string;
  kind: MixKind;
  title: string;
  detail: string;
  trackIds: string[];
  coverAlbumIds: string[];
  faces: MixFace[];
  suggested?: SuggestedSong[];
  coverUrls?: string[];
};

export type { Mix, MixFace, MixKind, SuggestedSong };
