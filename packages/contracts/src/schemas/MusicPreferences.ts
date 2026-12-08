import { z } from 'zod';

const MUSIC_HOME_SECTIONS = [
  'quickPicks',
  'madeForYou',
  'topMixes',
  'recents',
  'yourPlaylists',
  'editorsPlaylists',
  'releases',
  'trendingArtists',
  'popularAlbums',
  'stations',
  'favouriteStations',
  'recentStations',
  'popularStations',
] as const;

const MUSIC_HEROES = [
  'recentlyPlayed',
  'followedReleases',
  'trending',
  'featuredMix',
  'newest',
  'off',
] as const;

const MusicHomeSectionSchema = z.enum(MUSIC_HOME_SECTIONS);

const MusicHeroSchema = z.enum(MUSIC_HEROES);

const CountryCodeSchema = z.string().regex(/^[A-Z]{2}$/u);

const MusicPreferencesSchema = z.object({
  country: CountryCodeSchema.nullable(),
  homeCountry: CountryCodeSchema.nullable(),
  order: z.array(MusicHomeSectionSchema),
  hidden: z.array(MusicHomeSectionSchema),
  hero: MusicHeroSchema.nullable(),
  heroLeavesOutRequests: z.boolean(),
  blockedArtists: z.array(z.string()).default([]),
  blockedGenres: z.array(z.string()).default([]),
});

const MusicPreferencesChangeSchema = z.object({
  country: CountryCodeSchema.nullable().optional(),
  order: z.array(MusicHomeSectionSchema).max(MUSIC_HOME_SECTIONS.length).optional(),
  hidden: z.array(MusicHomeSectionSchema).max(MUSIC_HOME_SECTIONS.length).optional(),
  hero: MusicHeroSchema.nullable().optional(),
  heroLeavesOutRequests: z.boolean().optional(),
  blockedArtists: z.array(z.string().trim().min(1).max(256)).max(500).optional(),
  blockedGenres: z.array(z.string().trim().min(1).max(128)).max(200).optional(),
});

type MusicHomeSection = z.infer<typeof MusicHomeSectionSchema>;

type MusicHero = z.infer<typeof MusicHeroSchema>;

type MusicPreferences = z.infer<typeof MusicPreferencesSchema>;

type MusicPreferencesChange = z.infer<typeof MusicPreferencesChangeSchema>;

export type { MusicHero, MusicHomeSection, MusicPreferences, MusicPreferencesChange };

export {
  CountryCodeSchema,
  MUSIC_HEROES,
  MUSIC_HOME_SECTIONS,
  MusicHeroSchema,
  MusicHomeSectionSchema,
  MusicPreferencesChangeSchema,
  MusicPreferencesSchema,
};
