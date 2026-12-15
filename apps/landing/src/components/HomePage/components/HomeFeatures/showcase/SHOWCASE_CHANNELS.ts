import type { LiveChannel } from '@ValenceContracts/schemas/LiveTv';

const SHOWCASE_CHANNELS: readonly LiveChannel[] = [
  ['BBC One', '1'],
  ['BBC Two', '2'],
  ['ITV1', '3'],
  ['Channel 4', '4'],
  ['Film4', '15'],
].map(([name, number], index) => ({
  id: `00000000-0000-4000-8000-00000000c00${index.toString()}`,
  sourceId: '00000000-0000-4000-8000-00000000b001',
  number: number ?? null,
  name: name ?? '',
  group: null,
  region: 'GB',
  health: null,
  checkedAt: null,
  hasLogo: false,
  isFavourite: index === 0,
  isEmbedded: false,
  isAdult: false,
  archiveDays: null,
}));

export { SHOWCASE_CHANNELS };
