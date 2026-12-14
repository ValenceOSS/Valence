const PHONES = [
  {
    label: 'Your music',
    turn: -16,
    lift: 70,
    spread: -2,
    finish: 'blue',
    src: '/phones/music.jpg',
    lightSrc: '/phones/music-light.jpg',
  },
  {
    label: 'A film to request',
    turn: -8,
    lift: 26,
    spread: -1,
    finish: 'silver',
    src: '/phones/discover.jpg',
    lightSrc: '/phones/discover-light.jpg',
  },
  {
    label: 'Now playing',
    turn: 0,
    lift: 0,
    spread: 0,
    finish: 'blue',
    src: '/phones/playing.jpg',
    lightSrc: '/phones/playing-light.jpg',
  },
  {
    label: 'A film',
    turn: 8,
    lift: 26,
    spread: 1,
    finish: 'silver',
    src: '/phones/title.jpg',
    lightSrc: '/phones/title-light.jpg',
  },
  {
    label: 'Your books',
    turn: 16,
    lift: 70,
    spread: 2,
    finish: 'blue',
    src: '/phones/books.jpg',
    lightSrc: '/phones/books-light.jpg',
  },
] as const;

export { PHONES };
