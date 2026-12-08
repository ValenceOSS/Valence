import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';

/**
 * A station from the radio directory, with whatever a test says differently.
 *
 * @param overrides - What the test says differently.
 * @returns The station.
 */
const aRadioStation = (overrides: Partial<RadioStation> = {}): RadioStation => ({
  key: 'rb:1',
  name: 'Jazz FM',
  streamUrl: 'https://example.test/jazz',
  logoUrl: null,
  defaultLogoUrl: null,
  iconScope: null,
  country: 'GB',
  tags: ['jazz', 'smooth', 'late'],
  codec: 'MP3',
  bitrate: 128,
  isFavourite: false,
  isOwn: false,
  playedAt: null,
  ...overrides,
});

export { aRadioStation };
