import { aShowcaseMix } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/aShowcaseMix';

const SHOWCASE_MIXES = [
  aShowcaseMix(
    'daily',
    'Daily Mix 1',
    'Sabrina Carpenter, Lorde, Taylor Swift and more',
    [0, 8, 10],
  ),
  aShowcaseMix(
    'daily',
    'Daily Mix 2',
    'Radiohead, Tame Impala, Arctic Monkeys and more',
    [3, 4, 6],
  ),
  aShowcaseMix('onRepeat', 'On Repeat', 'The songs you can’t stop playing', [1, 7, 9]),
  aShowcaseMix('decade', '2010s Mix', 'Daft Punk, Arctic Monkeys, Lorde and more', [2, 6, 8]),
  aShowcaseMix('throwback', 'Throwback', 'Fleetwood Mac, Radiohead and more', [5, 11, 3]),
];

export { SHOWCASE_MIXES };
