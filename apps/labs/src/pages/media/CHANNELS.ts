const CHANNELS = [
  {
    id: 'harbour-one',
    number: 1,
    name: 'Harbour One',
    shows: [
      ['Morning Tide', 60],
      ['The Long Field', 90],
      ['Night of the Comet', 120],
      ['Harbour News', 30],
    ],
  },
  {
    id: 'northlight',
    number: 2,
    name: 'Northlight',
    shows: [
      ['Gotham Nights', 60],
      ['Coastline', 30],
      ['The Lantern Room', 60],
      ['Late Desk', 30],
    ],
  },
  {
    id: 'kestrel',
    number: 3,
    name: 'Kestrel',
    shows: [
      ['Criminal Files', 90],
      ['Ashgrove', 60],
      ['Fault Lines', 60],
    ],
  },
  {
    id: 'atlas-history',
    number: 4,
    name: 'Atlas History',
    shows: [
      ['Raiders of the North', 45],
      ['Alone in the Wild', 45],
      ['Forged in Fire', 60],
      ['Lost Cities', 30],
    ],
  },
  {
    id: 'brightside',
    number: 5,
    name: 'Brightside',
    shows: [
      ['The Big Audition', 120],
      ['Brightside Tonight', 60],
    ],
  },
  {
    id: 'cinema-plus',
    number: 6,
    name: 'Cinema+',
    shows: [
      ['Sneakers', 120],
      ['Arrival', 120],
      ['The Quiet Year', 90],
    ],
  },
  {
    id: 'field-sport',
    number: 7,
    name: 'Field Sport',
    shows: [
      ['Matchday Live', 120],
      ['Highlights', 30],
      ['The Locker Room', 60],
    ],
  },
  {
    id: 'little-ones',
    number: 8,
    name: 'Little Ones',
    shows: [
      ['Puddle Jumpers', 15],
      ['Bramble & Bea', 15],
      ['Sky Builders', 30],
    ],
  },
  {
    id: 'world-24',
    number: 9,
    name: 'World 24',
    shows: [
      ['World Tonight', 30],
      ['Markets', 30],
      ['The Briefing', 30],
    ],
  },
  {
    id: 'deep-blue',
    number: 10,
    name: 'Deep Blue',
    shows: [
      ['Ocean Giants', 60],
      ['Reef Life', 30],
      ['Into the Trench', 60],
    ],
  },
  {
    id: 'retro-tv',
    number: 11,
    name: 'Retro TV',
    shows: [
      ['Twin Peaks', 60],
      ['The Avengers', 60],
      ['Cheers', 30],
    ],
  },
  {
    id: 'kitchen',
    number: 12,
    name: 'Kitchen',
    shows: [
      ['Bake Off Classics', 60],
      ['Ten Minute Suppers', 30],
      ['Street Food', 30],
    ],
  },
  {
    id: 'music-box',
    number: 13,
    name: 'Music Box',
    shows: [
      ['Chart Run', 60],
      ['Unplugged', 30],
    ],
  },
  { id: 'parliament', number: 14, name: 'Parliament', shows: [] },
] as const;

export { CHANNELS };
