import type { AdminScreenProps } from '@ValenceLabs/screens/admin/AdminScreen.types';
import { wave } from '@ValenceLabsSite/lab/wave';

const GB = 1024 ** 3;

const ADMIN = {
  name: 'DanFlix',
  version: '0.48.2',
  href: '#/screen-admin',
  streaming: 2,
  scanning: 'Films',
  titles: 2481,
  requests: 1,
  done: ['library'],
  readings: {
    processor: { value: '1%', trend: wave(36, 2, 1, 1) },
    memory: { value: '34%', trend: wave(36, 34, 2, 2) },
    graphics: { value: '18%', trend: wave(36, 18, 9, 3) },
    storage: { value: '12 MB/s', trend: wave(36, 12, 8, 6) },
    network: { value: '54 KB/s', up: '131 KB/s', streaming: '0 B/s', trend: wave(36, 80, 50, 4) },
  },
  load: {
    average: '23%',
    peak: '87%',
    peakAt: 'Sat 21:40',
    streams: 6,
    watched: '41 h',
    trend: wave(84, 28, 22, 5),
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
      doing: 'watching',
      title: 'Dune: Part Two',
      device: 'Living room TV',
      when: 'Now',
      state: 'directPlay',
    },
    {
      id: 'a2',
      who: 'Theo Lindqvist',
      doing: 'watching',
      title: 'Blade Runner 2049',
      device: 'iPad',
      when: 'Now',
      state: 'transcoding',
    },
    {
      id: 'a3',
      who: 'Ana Ruiz',
      doing: 'requested',
      title: 'Arrival',
      device: 'iPhone',
      when: '12 min ago',
      state: 'waiting',
    },
    {
      id: 'a4',
      who: 'Jun Park',
      doing: 'listenedTo',
      title: 'In Rainbows',
      device: 'Mac',
      when: '38 min ago',
      state: 'finished',
    },
    {
      id: 'a5',
      who: 'Maya Okafor',
      doing: 'watched',
      title: 'Interstellar',
      device: 'Living room TV',
      when: 'Yesterday, 22:14',
      state: 'finished',
    },
    {
      id: 'a6',
      who: 'Theo Lindqvist',
      doing: 'signedIn',
      title: 'New device',
      device: 'Firefox on Windows',
      when: 'Yesterday, 19:02',
      state: 'checkIt',
    },
  ],
} satisfies AdminScreenProps;

export { ADMIN };
