import { describe, expect, it, vi } from 'vitest';
import { createMemoryRecordStore } from '@ValenceRequests/stores/createMemoryRecordStore';
import { createProfileService } from '@ValenceRequests/profiles/createProfileService';
import { seedStarterProfiles } from '@ValenceRequests/profiles/seedStarterProfiles';
import type { QualityProfile } from '@ValenceContracts/schemas/QualityProfile';
import { DEFAULT_VIDEO_QUALITIES } from '@ValenceContracts/schemas/QualityProfile';

const aSeeding = (seededBefore: string[] = []) => {
  const profiles = createProfileService({ store: createMemoryRecordStore<QualityProfile>() });
  let names = [...seededBefore];

  return {
    profiles,
    names: () => names,
    seed: () =>
      seedStarterProfiles({
        profiles,
        seeded: () => Promise.resolve(names),
        remember: (next) => {
          names = [...next];

          return Promise.resolve();
        },
      }),
  };
};

describe('seedStarterProfiles', () => {
  it('gives a fresh server the profiles every server wants, for video and for music', async () => {
    const { profiles, seed } = aSeeding();

    expect(await seed()).toEqual(['4K', '1080p', '1080p or 720p', '720p', 'Any', 'Lossless']);

    const kinds = (await profiles.list()).map((profile) => profile.kind);

    expect(kinds.filter((kind) => kind === 'video')).toHaveLength(5);
    expect(kinds.filter((kind) => kind === 'music')).toHaveLength(1);
  });

  it('gives each of them what its name promises', async () => {
    const { profiles, seed } = aSeeding();

    await seed();

    const byName = new Map((await profiles.list()).map((profile) => [profile.name, profile]));

    expect(byName.get('4K')?.qualities).toEqual([
      'remux-2160p',
      'bluray-2160p',
      'webdl-2160p',
      'webrip-2160p',
      'hdtv-2160p',
    ]);
    expect(byName.get('1080p or 720p')?.qualities).toEqual(DEFAULT_VIDEO_QUALITIES);
    expect(byName.get('Lossless')?.musicQualities).toEqual(['flac24', 'flac', 'alac']);
  });

  it('leaves every one of them for the house to ask with, and none of them forced', async () => {
    const { profiles, seed } = aSeeding();

    await seed();

    for (const profile of await profiles.list()) {
      expect(profile).toMatchObject({
        isDefault: false,
        roleIds: [],
        accountIds: [],
        libraryIds: [],
      });
    }
  });

  it('marks 1080p and lossless for when nobody picks on a fresh server', async () => {
    const { profiles, seed } = aSeeding();

    await seed();

    expect(
      (await profiles.list())
        .filter((profile) => profile.isFallback)
        .map((profile) => profile.name),
    ).toEqual(['1080p', 'Lossless']);
  });

  it('never moves a mark an operator already set when a starter arrives later', async () => {
    const { profiles, seed } = aSeeding(['1080p or 720p', '720p', 'Any', 'Lossless']);
    const theirs = await profiles.add({ name: 'Their 1080p', kind: 'video', isFallback: true });

    await seed();

    expect((await profiles.find(theirs.id))?.isFallback).toBe(true);
    expect((await profiles.list()).filter((profile) => profile.isFallback)).toHaveLength(1);
  });

  it('adds no music starter to a server that already has its music profile', async () => {
    const { profiles, seed } = aSeeding(['4K', '1080p', '1080p or 720p', '720p', 'Any']);
    const theirs = await profiles.add({ name: 'Their music', kind: 'music' });

    expect(await seed()).toEqual([]);
    expect((await profiles.list()).map((profile) => profile.id)).toEqual([theirs.id]);
  });

  it('does nothing a second time', async () => {
    const { profiles, seed } = aSeeding();

    await seed();

    expect(await seed()).toEqual([]);
    expect(await profiles.list()).toHaveLength(6);
  });

  it('seeds only what a server has not seen, so a later version can add one', async () => {
    const { profiles, seed } = aSeeding(['4K', '1080p', '1080p or 720p', '720p', 'Any']);

    expect(await seed()).toEqual(['Lossless']);
    expect((await profiles.list()).map((profile) => profile.kind)).toEqual(['music']);
  });

  it('keeps a profile an operator deleted deleted', async () => {
    const { profiles, seed } = aSeeding();

    await seed();

    for (const profile of await profiles.list()) {
      await profiles.remove(profile.id);
    }

    expect(await seed()).toEqual([]);
    expect(await profiles.list()).toEqual([]);
  });

  it('leaves alone a profile whose name an operator has already taken, and stops offering it', async () => {
    const { profiles, seed, names } = aSeeding();
    const mine = await profiles.add({
      name: '4K',
      kind: 'video',
      qualities: ['remux-1080p', 'bluray-1080p', 'webdl-1080p', 'webrip-1080p', 'hdtv-1080p'],
    });

    expect(await seed()).not.toContain('4K');
    expect((await profiles.find(mine.id))?.qualities).toHaveLength(5);
    expect(names()).toContain('4K');
  });

  it('records every name it has seen, so a restart does not do it again', async () => {
    const remember = vi.fn((names: readonly string[]) => {
      void names;

      return Promise.resolve();
    });
    const profiles = createProfileService({ store: createMemoryRecordStore<QualityProfile>() });

    await seedStarterProfiles({ profiles, seeded: () => Promise.resolve([]), remember });

    expect(remember).toHaveBeenCalledOnce();
    expect(remember).toHaveBeenCalledWith(expect.arrayContaining(['4K', 'Lossless']));
  });
});
