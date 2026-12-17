type Film = {
  id: string;
  title: string;
  year: number;
  runtime: string;
  score: number;
  size: string;
  rating: string;
  quality: readonly string[];
  genres: readonly string[];
  synopsis: string;
  poster: string;
  backdrop: string;
  director: string;
  watched?: number | undefined;
  position?: string | undefined;
  left?: string | undefined;
};

const art = (file: string) => `/art/${file}`;

const FILMS: readonly Film[] = [
  {
    id: 'interstellar',
    title: 'Interstellar',
    year: 2014,
    runtime: '2:49:03',
    score: 8.7,
    size: '58.2 GB',
    rating: '12A',
    quality: ['4K', 'Dolby Vision', 'Atmos'],
    genres: ['Science fiction', 'Drama', 'Adventure'],
    synopsis:
      'With crops failing and dust storms closing in, a former pilot leaves his children behind to lead a crew through a wormhole near Saturn, searching for a planet that can take humanity in before time on Earth runs out.',
    poster: art('interstellar-poster-w640.webp'),
    backdrop: art('interstellar-backdrop-w1280.webp'),
    director: 'Christopher Nolan',
    watched: 42,
    position: '1:11:20',
    left: '1h 37m left',
  },
  {
    id: 'dune-part-two',
    title: 'Dune: Part Two',
    year: 2024,
    runtime: '2:46:12',
    score: 8.5,
    size: '64.7 GB',
    rating: '12A',
    quality: ['4K', 'HDR10', 'Atmos'],
    genres: ['Science fiction', 'Adventure'],
    synopsis:
      'Paul Atreides joins Chani and the Fremen on a path of revenge against the conspirators who destroyed his family, while visions of a holy war he could unleash grow harder to ignore.',
    poster: art('dune-part-two-poster-w640.webp'),
    backdrop: art('dune-part-two-backdrop-w1280.webp'),
    director: 'Denis Villeneuve',
    watched: 71,
    position: '1:58:04',
    left: '48m left',
  },
  {
    id: 'blade-runner-2049',
    title: 'Blade Runner 2049',
    year: 2017,
    runtime: '2:43:51',
    score: 8.0,
    size: '51.9 GB',
    rating: '15',
    quality: ['4K', 'HDR10', '7.1'],
    genres: ['Science fiction', 'Thriller'],
    synopsis:
      'Thirty years after the first film, a new blade runner digs up a long-buried secret that could plunge what is left of society into chaos, and goes looking for Rick Deckard, missing for three decades.',
    poster: art('blade-runner-2049-poster-w640.webp'),
    backdrop: art('blade-runner-2049-backdrop-w1280.webp'),
    director: 'Denis Villeneuve',
    watched: 18,
    position: '29:31',
    left: '2h 14m left',
  },
  {
    id: 'arrival',
    title: 'Arrival',
    year: 2016,
    runtime: '1:56:17',
    score: 7.9,
    size: '22.4 GB',
    rating: '12A',
    quality: ['1080p', 'Dolby Digital', '5.1'],
    genres: ['Science fiction', 'Drama'],
    synopsis:
      'When twelve vessels touch down around the world, a linguist is brought in to work out what the visitors want, and finds that learning their language changes how she remembers her life.',
    poster: art('arrival-poster-w640.webp'),
    backdrop: art('arrival-poster-w640.webp'),
    director: 'Denis Villeneuve',
  },
  {
    id: 'inception',
    title: 'Inception',
    year: 2010,
    runtime: '2:28:07',
    score: 8.8,
    size: '41.3 GB',
    rating: '12A',
    quality: ['4K', 'HDR10', '5.1'],
    genres: ['Action', 'Science fiction'],
    synopsis:
      'A thief who steals secrets from inside dreams is offered a way home if he can do the reverse: plant an idea in the mind of an heir to an energy empire.',
    poster: art('inception-poster-w640.webp'),
    backdrop: art('inception-poster-w640.webp'),
    director: 'Christopher Nolan',
    watched: 63,
    position: '1:33:12',
    left: '55m left',
  },
  {
    id: 'oppenheimer',
    title: 'Oppenheimer',
    year: 2023,
    runtime: '3:00:22',
    score: 8.3,
    size: '71.6 GB',
    rating: '15',
    quality: ['4K', 'HDR10', 'Atmos'],
    genres: ['Drama', 'History'],
    synopsis:
      'The story of J. Robert Oppenheimer, from his years as a young physicist to the Manhattan Project and the security hearing that turned the country against him.',
    poster: art('oppenheimer-poster-w640.webp'),
    backdrop: art('oppenheimer-poster-w640.webp'),
    director: 'Christopher Nolan',
  },
  {
    id: 'parasite',
    title: 'Parasite',
    year: 2019,
    runtime: '2:12:23',
    score: 8.5,
    size: '18.8 GB',
    rating: '15',
    quality: ['1080p', 'DTS-HD', '5.1'],
    genres: ['Thriller', 'Comedy', 'Drama'],
    synopsis:
      'One by one, the members of a struggling family talk their way into jobs in a wealthy household, until a visitor at the door threatens everything they have built.',
    poster: art('parasite-poster-w640.webp'),
    backdrop: art('parasite-poster-w640.webp'),
    director: 'Bong Joon-ho',
  },
  {
    id: 'the-dark-knight',
    title: 'The Dark Knight',
    year: 2008,
    runtime: '2:32:30',
    score: 9.0,
    size: '44.0 GB',
    rating: '12A',
    quality: ['4K', 'HDR10', '5.1'],
    genres: ['Action', 'Crime', 'Drama'],
    synopsis:
      'Batman, Lieutenant Gordon and district attorney Harvey Dent set out to dismantle the mob in Gotham, until a criminal calling himself the Joker throws the city into chaos.',
    poster: art('the-dark-knight-poster-w640.webp'),
    backdrop: art('the-dark-knight-poster-w640.webp'),
    director: 'Christopher Nolan',
    watched: 9,
    position: '13:44',
    left: '2h 18m left',
  },
  {
    id: 'fight-club',
    title: 'Fight Club',
    year: 1999,
    runtime: '2:19:02',
    score: 8.8,
    size: '16.2 GB',
    rating: '18',
    quality: ['1080p', 'DTS', '5.1'],
    genres: ['Drama', 'Thriller'],
    synopsis:
      'An insomniac office worker and a soap salesman start an underground fight club that grows into something far more dangerous.',
    poster: art('fight-club-poster-w640.webp'),
    backdrop: art('fight-club-poster-w640.webp'),
    director: 'David Fincher',
  },
];

const filmOf = (id: string): Film => FILMS.find((f) => f.id === id) ?? FILMS[0]!;

const PROFILE = { name: 'Marques', src: art('in-rainbows-w342.webp') };

export { FILMS, PROFILE, filmOf };
export type { Film };
