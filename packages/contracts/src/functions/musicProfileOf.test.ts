import { describe, expect, it } from 'vitest';
import { musicProfileOf } from '@ValenceContracts/functions/musicProfileOf';
import type { ProfileKind, QualityProfile } from '@ValenceContracts/schemas/QualityProfile';

const aProfile = (
  id: string,
  kind: ProfileKind,
  extra: Partial<QualityProfile> = {},
): QualityProfile => ({
  id,
  name: id,
  kind,
  qualities: [],
  musicQualities: [],
  smallestMb: null,
  largestMb: null,
  sizes: [],
  preferredWords: [],
  requiredWords: [],
  bannedWords: [],
  formats: [],
  minFormatScore: 0,
  upgradeUntilFormatScore: null,
  isUpgrading: false,
  releaseWait: 'digital',
  cutoff: null,
  upgradeUntilMusicQuality: null,
  libraryIds: [],
  preferredLanguage: null,
  animeAudio: 'subbed',
  isDefault: false,
  isFallback: false,
  roleIds: [],
  accountIds: [],
  position: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

describe('musicProfileOf', () => {
  it('takes the music profile marked to always be used', () => {
    expect(
      musicProfileOf([
        aProfile('hd', 'video', { isDefault: true }),
        aProfile('lossless', 'music', { isFallback: true }),
        aProfile('mp3', 'music', { isDefault: true }),
      ])?.id,
    ).toBe('mp3');
  });

  it('takes the one marked for when no quality is chosen where none is always used', () => {
    expect(
      musicProfileOf([
        aProfile('mp3', 'music'),
        aProfile('lossless', 'music', { isFallback: true }),
      ])?.id,
    ).toBe('lossless');
  });

  it('takes the first music profile where neither is marked, and nothing where there is none', () => {
    expect(
      musicProfileOf([aProfile('hd', 'video'), aProfile('any', 'music'), aProfile('mp3', 'music')])
        ?.id,
    ).toBe('any');
    expect(musicProfileOf([aProfile('hd', 'video')])).toBeNull();
  });
});
