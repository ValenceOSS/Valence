import type { AdminScreenProps } from '@ValenceLabs/screens/admin/AdminScreen.types';

const TREND = [1, 3, 2, 4];
const GB = 1024 ** 3;

const ADMIN = {
  name: 'Home server',
  version: '1.2.3',
  href: '#/admin',
  streaming: 2,
  scanning: 'Films',
  titles: 2481,
  requests: 1,
  done: ['library'],
  readings: {
    processor: { value: '1%', trend: TREND },
    memory: { value: '34%', trend: TREND },
    graphics: { value: '18%', trend: TREND },
    storage: { value: '12 MB/s', trend: TREND },
    network: { value: '54 KB/s', up: '131 KB/s', streaming: '0 B/s', trend: TREND },
  },
  load: {
    average: '23%',
    peak: '87%',
    peakAt: 'Sat 21:40',
    streams: 6,
    watched: '41 h',
    trend: TREND,
  },
  disk: {
    path: '/media',
    total: 8000 * GB,
    parts: { films: 3420 * GB, shows: 2150 * GB, music: 412 * GB, valence: 96 * GB },
  },
  activity: [
    {
      id: 'a1',
      who: 'Maya Okafor',
      doing: 'listenedTo',
      title: 'In Rainbows',
      device: 'Mac',
      when: 'Now',
      state: 'transcoding',
    },
  ],
} satisfies AdminScreenProps;

export { ADMIN };
