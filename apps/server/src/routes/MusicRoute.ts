import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import { ArtworkSizeSchema } from '@ValenceServer/routes/ArtworkSizeSchema';
import {
  AudioQualitySchema,
  LyricsSchema,
  MusicAlbumDetailSchema,
  MusicAlbumListSchema,
  MusicArtistDetailSchema,
  MusicArtistListSchema,
  MusicGenreListSchema,
  MusicTrackListSchema,
} from '@ValenceContracts/schemas/Music';
import { MusicSearchSchema } from '@ValenceContracts/schemas/MusicSearch';
import { ArtistDiscographySchema } from '@ValenceContracts/schemas/ArtistDiscography';
import { MusicSongPageSchema, MusicSongsQuerySchema } from '@ValenceContracts/schemas/MusicSongs';
import { MusicMixListSchema, MusicMixSchema } from '@ValenceContracts/schemas/MusicMix';
import { EditorsShelvesSchema } from '@ValenceContracts/schemas/MusicEditors';
import { MusicRecentlyPlayedSchema } from '@ValenceContracts/schemas/MusicRecentlyPlayed';
import {
  MusicPreferencesChangeSchema,
  MusicPreferencesSchema,
} from '@ValenceContracts/schemas/MusicPreferences';
import {
  MusicDeviceListSchema,
  ReportNowPlayingSchema,
  SendMusicCommandSchema,
} from '@ValenceContracts/schemas/MusicRemote';
import {
  AddPlaylistEntriesSchema,
  CreatePlaylistSchema,
  MovePlaylistEntrySchema,
  PlaylistDetailSchema,
  PlaylistListSchema,
  PlaylistSummarySchema,
  UpdatePlaylistSchema,
} from '@ValenceContracts/schemas/Playlist';

const MusicError = RefusalSchema.openapi('MusicError');

const json = <Schema extends z.ZodType>(description: string, schema: Schema) => ({
  description,
  content: { 'application/json': { schema } },
});

const refused = {
  401: json('Not signed in', MusicError),
  404: json('Not there, or not for you', MusicError),
};

const fillsItself = {
  ...refused,
  409: json('A smart playlist fills itself from its rules', MusicError),
};

const listAlbumsRoute = createRoute({
  method: 'get',
  path: '/api/music/albums',
  tags: ['Music'],
  summary: 'List the albums in every music library you can see',
  request: {
    query: z.object({
      order: z.enum(['recent', 'title', 'year', 'played']).optional(),
      compilations: z
        .enum(['true', 'false'])
        .transform((value) => value === 'true')
        .optional(),
      limit: z.coerce.number().int().positive().max(500).optional(),
      offset: z.coerce.number().int().nonnegative().optional(),
    }),
  },
  responses: {
    200: json('The albums', MusicAlbumListSchema.openapi('MusicAlbumList')),
    401: json('Not signed in', MusicError),
  },
});

const listArtistsRoute = createRoute({
  method: 'get',
  path: '/api/music/artists',
  tags: ['Music'],
  summary: 'List the artists with an album in a music library you can see, or the ones you follow',
  request: {
    query: z.object({
      order: z.enum(['title', 'recent']).optional(),
      favourites: z
        .enum(['true', 'false'])
        .transform((value) => value === 'true')
        .optional(),
      limit: z.coerce.number().int().positive().max(1000).optional(),
      offset: z.coerce.number().int().nonnegative().optional(),
    }),
  },
  responses: {
    200: json('The artists', MusicArtistListSchema.openapi('MusicArtistList')),
    401: json('Not signed in', MusicError),
  },
});

const readAlbumRoute = createRoute({
  method: 'get',
  path: '/api/music/albums/{albumId}',
  tags: ['Music'],
  summary: 'Read an album and its tracks',
  request: { params: z.object({ albumId: z.string().uuid() }) },
  responses: {
    200: json('The album', MusicAlbumDetailSchema.openapi('MusicAlbumDetail')),
    ...refused,
  },
});

const readAlbumArtworkRoute = createRoute({
  method: 'get',
  path: '/api/music/albums/{albumId}/artwork',
  tags: ['Music'],
  summary: 'Read an album’s cover',
  request: {
    params: z.object({ albumId: z.string().uuid() }),
    query: z.object({
      size: ArtworkSizeSchema.optional().openapi({
        description:
          'Asks for the cover narrowed, as WebP, rather than whole; a server that does not know it sends the whole cover',
      }),
    }),
  },
  responses: { 200: { description: 'The cover' }, ...refused },
});

const readArtistRoute = createRoute({
  method: 'get',
  path: '/api/music/artists/{artistId}',
  tags: ['Music'],
  summary: 'Read an artist, their albums, what they appear on and their best-loved songs',
  request: { params: z.object({ artistId: z.string().uuid() }) },
  responses: {
    200: json('The artist', MusicArtistDetailSchema.openapi('MusicArtistDetail')),
    ...refused,
  },
});

const readDiscographyRoute = createRoute({
  method: 'get',
  path: '/api/music/artists/{artistId}/discography',
  tags: ['Music'],
  summary: 'Everything an artist has put out, and which of it is in the library',
  description:
    'Every release group MusicBrainz lists for the artist, newest first, each with the album in the library it matches where there is one: by its release group, or else by its title once what an edition adds is taken off.',
  request: { params: z.object({ artistId: z.string().uuid() }) },
  responses: {
    200: json('The discography', ArtistDiscographySchema.openapi('ArtistDiscography')),
    ...refused,
  },
});

const readArtistImageRoute = createRoute({
  method: 'get',
  path: '/api/music/artists/{artistId}/image',
  tags: ['Music'],
  summary: 'Read an artist’s picture',
  request: { params: z.object({ artistId: z.string().uuid() }) },
  responses: { 200: { description: 'The picture' }, ...refused },
});

const readArtistBannerRoute = createRoute({
  method: 'get',
  path: '/api/music/artists/{artistId}/banner',
  tags: ['Music'],
  summary: 'Read the wide picture an artist’s page is headed with',
  request: { params: z.object({ artistId: z.string().uuid() }) },
  responses: { 200: { description: 'The picture' }, ...refused },
});

const followArtistRoute = createRoute({
  method: 'put',
  path: '/api/music/artists/{artistId}/favourite',
  tags: ['Music'],
  summary: 'Follow an artist',
  request: { params: z.object({ artistId: z.string().uuid() }) },
  responses: {
    200: json('Followed', z.object({ isFavourite: z.boolean() })),
    ...refused,
  },
});

const unfollowArtistRoute = createRoute({
  method: 'delete',
  path: '/api/music/artists/{artistId}/favourite',
  tags: ['Music'],
  summary: 'Stop following an artist',
  request: { params: z.object({ artistId: z.string().uuid() }) },
  responses: {
    200: json('No longer followed', z.object({ isFavourite: z.boolean() })),
    ...refused,
  },
});

const listTracksRoute = createRoute({
  method: 'get',
  path: '/api/music/tracks',
  tags: ['Music'],
  summary: 'Read tracks by id, in the order they were asked for',
  request: {
    query: z.object({
      ids: z
        .string()
        .transform((value) => value.split(',').filter((id) => id !== ''))
        .pipe(z.array(z.string().uuid()).max(1000)),
    }),
  },
  responses: {
    200: json('The tracks', MusicTrackListSchema.openapi('MusicTrackList')),
    401: json('Not signed in', MusicError),
  },
});

const listPicksRoute = createRoute({
  method: 'post',
  path: '/api/music/picks',
  tags: ['Music'],
  summary: 'Songs from the library to mix into a queue, for smart shuffle',
  description:
    'Songs that are not in the queue, chosen by how much they share with it (its artists and its genres) and with what this profile likes and follows, with some chance mixed in.',
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            trackIds: z.array(z.string().uuid()).min(1).max(1000),
            limit: z.number().int().positive().max(100).optional(),
          }),
        },
      },
    },
  },
  responses: {
    200: json('The songs, best first', MusicTrackListSchema),
    401: json('Not signed in', MusicError),
  },
});

const listSongsRoute = createRoute({
  method: 'get',
  path: '/api/music/songs',
  tags: ['Music'],
  summary: 'Every song you may hear, a page at a time',
  description:
    'Sorted by title, artist, album, year, when it was added, length or how often this profile has played it, and narrowed by words in the title, album or artist, a genre, liked songs only, or lossless or lossy files. Says how many songs match in all and how long they last together.',
  request: { query: MusicSongsQuerySchema },
  responses: {
    200: json('A page of songs', MusicSongPageSchema.openapi('MusicSongPage')),
    401: json('Not signed in', MusicError),
  },
});

const listLikedRoute = createRoute({
  method: 'get',
  path: '/api/music/liked',
  tags: ['Music'],
  summary: 'The songs you have liked, newest first',
  responses: {
    200: json('The songs', MusicTrackListSchema),
    401: json('Not signed in', MusicError),
  },
});

const listGenresRoute = createRoute({
  method: 'get',
  path: '/api/music/genres',
  tags: ['Music'],
  summary: 'The genres of the albums you can hear, A to Z',
  responses: {
    200: json('The genres', MusicGenreListSchema.openapi('MusicGenreList')),
    401: json('Not signed in', MusicError),
  },
});

const listEditorsShelvesRoute = createRoute({
  method: 'get',
  path: '/api/music/editors',
  tags: ['Music'],
  summary: 'The playlists the catalogues’ editors are showing',
  description:
    'Rows of playlists from Apple Music’s browse page for this server’s country, the season’s among them, or Deezer’s most played where Apple has none. Following one imports it, kept in step.',
  responses: {
    200: json('The rows', EditorsShelvesSchema.openapi('MusicEditorsShelves')),
    401: json('Not signed in', MusicError),
  },
});

const MixKindsAskedSchema = z.object({
  kinds: z
    .string()
    .max(1000)
    .optional()
    .openapi({ description: 'The kinds of mix the app can show, comma separated' }),
});

const listMixesRoute = createRoute({
  method: 'get',
  path: '/api/music/mixes',
  tags: ['Music'],
  summary: 'The mixes Valence has made for this profile today',
  description:
    'Daily mixes of the artists this profile plays together, what it has had on repeat this month, what it played a lot and has not lately, the best of the artists it plays most, a mix for each genre and decade there is plenty of, and what it has not played this year. They are made once a day. An app names the kinds of mix it can show; one that names none gets only the kinds every app has always read, with a plain library mix of a newer kind sent as a genre mix.',
  request: { query: MixKindsAskedSchema },
  responses: {
    200: json('The mixes, the personal ones first', MusicMixListSchema.openapi('MusicMixList')),
    401: json('Not signed in', MusicError),
  },
});

const listRecentlyPlayedRoute = createRoute({
  method: 'get',
  path: '/api/music/recently-played',
  tags: ['Music'],
  summary: 'The places this profile played music from lately',
  description:
    'The albums, artists, playlists and mixes this profile started playing, and its liked songs, the latest first, each once. A song found by searching counts as its album; all the songs in the library, and a radio started from a song or a page, count as nowhere. A place that has gone, or that this profile can no longer see, is left out. An app names the kinds of mix it can show, as it does for the mixes.',
  request: { query: MixKindsAskedSchema },
  responses: {
    200: json(
      'What was played lately, the latest first',
      MusicRecentlyPlayedSchema.openapi('MusicRecentlyPlayed'),
    ),
    401: json('Not signed in', MusicError),
  },
});

const readMusicPreferencesRoute = createRoute({
  method: 'get',
  path: '/api/music/preferences',
  tags: ['Music'],
  summary: 'What this profile chose for its music',
  description:
    'Its country, which radio and the charts start from, falling back to the server’s; the order of the music home’s sections and which are hidden; and what the home leads with. A section left out of the order takes its usual place.',
  responses: {
    200: json('What the profile chose', MusicPreferencesSchema.openapi('MusicPreferences')),
    ...refused,
  },
});

const changeMusicPreferencesRoute = createRoute({
  method: 'patch',
  path: '/api/music/preferences',
  tags: ['Music'],
  summary: 'Change what this profile chose for its music',
  description: 'Changes only what is named, and answers with everything the profile has chosen.',
  request: {
    body: {
      content: {
        'application/json': {
          schema: MusicPreferencesChangeSchema.openapi('MusicPreferencesChange'),
        },
      },
    },
  },
  responses: {
    200: json('What the profile chose now', MusicPreferencesSchema),
    ...refused,
  },
});

const readMixRoute = createRoute({
  method: 'get',
  path: '/api/music/mixes/{mixId}',
  tags: ['Music'],
  summary: 'One of the mixes Valence has made for this profile, with its songs',
  description:
    'An app names the kinds of mix it can show, as it does for the list; one that names none is sent a plain library mix of a newer kind as a genre mix.',
  request: {
    params: z.object({ mixId: z.string().min(1).max(120) }),
    query: MixKindsAskedSchema,
  },
  responses: {
    200: json('The mix', MusicMixSchema.openapi('MusicMix')),
    401: json('Not signed in', MusicError),
    404: json('No such mix today', MusicError),
  },
});

const searchMusicRoute = createRoute({
  method: 'get',
  path: '/api/music/search',
  tags: ['Music'],
  summary: 'Search songs, albums, artists and playlists',
  request: { query: z.object({ q: z.string().max(200) }) },
  responses: {
    200: json('What matched', MusicSearchSchema.openapi('MusicSearch')),
    401: json('Not signed in', MusicError),
  },
});

const readLyricsRoute = createRoute({
  method: 'get',
  path: '/api/music/tracks/{trackId}/lyrics',
  tags: ['Music'],
  summary: 'Read a track’s lyrics, with the time each line is sung where they are synced',
  request: { params: z.object({ trackId: z.string().uuid() }) },
  responses: { 200: json('The lyrics', LyricsSchema.openapi('Lyrics')), ...refused },
});

const streamTrackRoute = createRoute({
  method: 'get',
  path: '/api/music/tracks/{trackId}/stream',
  tags: ['Music'],
  summary: 'Stream a track at a quality, with range requests',
  request: {
    params: z.object({ trackId: z.string().uuid() }),
    query: z.object({ quality: AudioQualitySchema.default('lossless') }),
  },
  responses: {
    200: { description: 'The track' },
    206: { description: 'Part of the track' },
    ...refused,
  },
});

const castTrackRoute = createRoute({
  method: 'post',
  path: '/api/music/tracks/{trackId}/cast',
  tags: ['Music'],
  summary: 'Get an address for a track, for a device being cast to',
  description:
    'A device being cast to, such as a Chromecast, has no session of its own, so it cannot read the track at the address this listener streams it from. This answers an address carrying a ticket instead, good for that track at that quality only, and for a few hours.',
  request: {
    params: z.object({ trackId: z.string().uuid() }),
    query: z.object({ quality: AudioQualitySchema.default('lossless') }),
  },
  responses: {
    200: json(
      'The address to hand the device',
      z.object({ address: z.string() }).openapi('MusicCastAddress'),
    ),
    ...refused,
  },
});

const streamCastTrackRoute = createRoute({
  method: 'get',
  path: '/api/music/cast/{ticket}',
  tags: ['Music'],
  summary: 'Stream a track to a device being cast to, with range requests',
  request: { params: z.object({ ticket: z.string().min(1) }) },
  responses: {
    200: { description: 'The track' },
    206: { description: 'Part of the track' },
    404: json('No such ticket or track', MusicError),
  },
});

const listDevicesRoute = createRoute({
  method: 'get',
  path: '/api/music/devices',
  tags: ['Music'],
  summary: 'Every copy of Valence your profile has open, and what each is playing',
  responses: {
    200: json('The devices', MusicDeviceListSchema.openapi('MusicDeviceList')),
    401: json('Not signed in', MusicError),
  },
});

const reportNowPlayingRoute = createRoute({
  method: 'post',
  path: '/api/music/devices/now-playing',
  tags: ['Music'],
  summary: 'Say what this device is playing, so your other devices can show and control it',
  request: {
    body: { content: { 'application/json': { schema: ReportNowPlayingSchema } }, required: true },
  },
  responses: {
    200: json('Heard', z.object({ ok: z.boolean() })),
    ...refused,
  },
});

const commandDeviceRoute = createRoute({
  method: 'post',
  path: '/api/music/devices/{clientId}/command',
  tags: ['Music'],
  summary: 'Tell another of your devices to play, pause, skip or take over what is playing',
  request: {
    params: z.object({ clientId: z.string().min(1).max(120) }),
    body: { content: { 'application/json': { schema: SendMusicCommandSchema } }, required: true },
  },
  responses: {
    200: json('Sent', z.object({ ok: z.boolean() })),
    ...refused,
  },
});

const listPlaylistsRoute = createRoute({
  method: 'get',
  path: '/api/playlists',
  tags: ['Playlists'],
  summary: 'Your playlists, and the ones others have shared',
  responses: {
    200: json('The playlists', PlaylistListSchema.openapi('PlaylistList')),
    401: json('Not signed in', MusicError),
  },
});

const createPlaylistRoute = createRoute({
  method: 'post',
  path: '/api/playlists',
  tags: ['Playlists'],
  summary:
    'Make a playlist, optionally with things in it already, or a smart one that fills itself',
  request: {
    body: { content: { 'application/json': { schema: CreatePlaylistSchema } }, required: true },
  },
  responses: {
    201: json('The playlist', PlaylistSummarySchema.openapi('PlaylistSummary')),
    401: json('Not signed in', MusicError),
  },
});

const readPlaylistRoute = createRoute({
  method: 'get',
  path: '/api/playlists/{playlistId}',
  tags: ['Playlists'],
  summary: 'Read a playlist, leaving out anything you may not see',
  request: { params: z.object({ playlistId: z.string().uuid() }) },
  responses: {
    200: json('The playlist', PlaylistDetailSchema.openapi('PlaylistDetail')),
    ...refused,
  },
});

const updatePlaylistRoute = createRoute({
  method: 'patch',
  path: '/api/playlists/{playlistId}',
  tags: ['Playlists'],
  summary: 'Rename, describe, share or order one of your playlists, or change a smart one’s rules',
  request: {
    params: z.object({ playlistId: z.string().uuid() }),
    body: { content: { 'application/json': { schema: UpdatePlaylistSchema } }, required: true },
  },
  responses: {
    200: json('The playlist', PlaylistSummarySchema),
    ...refused,
    409: json('Only a smart playlist has rules', MusicError),
  },
});

const removePlaylistRoute = createRoute({
  method: 'delete',
  path: '/api/playlists/{playlistId}',
  tags: ['Playlists'],
  summary: 'Delete one of your playlists',
  request: { params: z.object({ playlistId: z.string().uuid() }) },
  responses: { 200: json('Deleted', z.object({ removed: z.boolean() })), ...refused },
});

const addPlaylistEntriesRoute = createRoute({
  method: 'post',
  path: '/api/playlists/{playlistId}/entries',
  tags: ['Playlists'],
  summary: 'Add to the end of one of your playlists',
  request: {
    params: z.object({ playlistId: z.string().uuid() }),
    body: { content: { 'application/json': { schema: AddPlaylistEntriesSchema } }, required: true },
  },
  responses: { 200: json('How many were added', z.object({ added: z.number() })), ...fillsItself },
});

const movePlaylistEntryRoute = createRoute({
  method: 'patch',
  path: '/api/playlists/{playlistId}/entries/{entryId}',
  tags: ['Playlists'],
  summary: 'Move an entry to just after another, or to the top',
  request: {
    params: z.object({ playlistId: z.string().uuid(), entryId: z.string().uuid() }),
    body: { content: { 'application/json': { schema: MovePlaylistEntrySchema } }, required: true },
  },
  responses: { 200: json('Moved', z.object({ moved: z.boolean() })), ...fillsItself },
});

const dropPlaylistEntryRoute = createRoute({
  method: 'delete',
  path: '/api/playlists/{playlistId}/entries/{entryId}',
  tags: ['Playlists'],
  summary: 'Take an entry out of one of your playlists',
  request: { params: z.object({ playlistId: z.string().uuid(), entryId: z.string().uuid() }) },
  responses: { 200: json('Taken out', z.object({ removed: z.boolean() })), ...fillsItself },
});

const linkPlaylistEntryRoute = createRoute({
  method: 'put',
  path: '/api/playlists/{playlistId}/entries/{entryId}/link',
  tags: ['Playlists'],
  summary: 'Link an entry of one of your playlists to a track in the library',
  description:
    'For a song a playlist names that the library was not found to hold. The link is remembered, so the same song in any playlist imported later finds the same track.',
  request: {
    params: z.object({ playlistId: z.string().uuid(), entryId: z.string().uuid() }),
    body: {
      content: { 'application/json': { schema: z.object({ trackId: z.string().min(1) }) } },
      required: true,
    },
  },
  responses: { 200: json('Linked', z.object({ linked: z.boolean() })), ...fillsItself },
});

const unlinkPlaylistEntryRoute = createRoute({
  method: 'delete',
  path: '/api/playlists/{playlistId}/entries/{entryId}/link',
  tags: ['Playlists'],
  summary: 'Unlink an entry of one of your playlists from the track it plays',
  description:
    'The entry is kept as the song it names, not found in the library, and the track is no longer remembered for that song.',
  request: { params: z.object({ playlistId: z.string().uuid(), entryId: z.string().uuid() }) },
  responses: { 200: json('Unlinked', z.object({ linked: z.boolean() })), ...fillsItself },
});

export {
  addPlaylistEntriesRoute,
  castTrackRoute,
  changeMusicPreferencesRoute,
  commandDeviceRoute,
  createPlaylistRoute,
  dropPlaylistEntryRoute,
  followArtistRoute,
  linkPlaylistEntryRoute,
  listAlbumsRoute,
  listArtistsRoute,
  listDevicesRoute,
  listEditorsShelvesRoute,
  listGenresRoute,
  listLikedRoute,
  listMixesRoute,
  listRecentlyPlayedRoute,
  listPicksRoute,
  listPlaylistsRoute,
  listSongsRoute,
  listTracksRoute,
  movePlaylistEntryRoute,
  readAlbumArtworkRoute,
  readAlbumRoute,
  readArtistBannerRoute,
  readArtistImageRoute,
  readArtistRoute,
  readDiscographyRoute,
  readLyricsRoute,
  readMixRoute,
  readMusicPreferencesRoute,
  readPlaylistRoute,
  removePlaylistRoute,
  reportNowPlayingRoute,
  searchMusicRoute,
  streamCastTrackRoute,
  streamTrackRoute,
  unfollowArtistRoute,
  unlinkPlaylistEntryRoute,
  updatePlaylistRoute,
};
