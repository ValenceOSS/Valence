const SHOWCASE_STORIES: Readonly<
  Record<string, { overview: string; rating: number; genres: readonly string[] }>
> = {
  'Dune: Part Two': {
    overview:
      'Paul Atreides joins the Fremen of Arrakis and wages war on the house that destroyed his family, torn between love and a future only he can see.',
    rating: 8.1,
    genres: ['Science Fiction', 'Adventure'],
  },
  'Blade Runner 2049': {
    overview:
      'Thirty years on, a new blade runner digs up a long-buried secret that leads him into the desert in search of a man missing for decades.',
    rating: 7.6,
    genres: ['Science Fiction', 'Drama'],
  },
  Interstellar: {
    overview:
      'With Earth failing, a former pilot leads a crew through a wormhole near Saturn to find humanity a new home among the stars.',
    rating: 8.4,
    genres: ['Science Fiction', 'Drama'],
  },
};

export { SHOWCASE_STORIES };
