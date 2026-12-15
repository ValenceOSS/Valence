type HomeFeature = {
  id: 'library' | 'music' | 'audiobooks' | 'live' | 'requests';
  title: string;
  description: string;
  stops: readonly (readonly [number, number, number])[] | undefined;
};

export type { HomeFeature };
