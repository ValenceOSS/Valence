type ChartedAlbum = { id: string; title: string; artist: string; coverUrl: string | null };

type ChartedArtist = { id: string; name: string; pictureUrl: string | null };

type MusicCharts = { albums: ChartedAlbum[]; artists: ChartedArtist[] };

export type { ChartedAlbum, ChartedArtist, MusicCharts };
