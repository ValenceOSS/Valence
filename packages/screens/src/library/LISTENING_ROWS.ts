const LISTENING_ROWS = [
  'audiobooks',
  'nextInSeries',
  'madeForYou',
  'played',
  'newMusic',
  'radio',
] as const;

type ListeningRow = (typeof LISTENING_ROWS)[number];

export type { ListeningRow };

export { LISTENING_ROWS };
