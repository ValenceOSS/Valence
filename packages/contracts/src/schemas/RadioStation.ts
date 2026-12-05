import { z } from 'zod';

const RadioStationSchema = z.object({
  key: z.string().min(1).max(255),
  name: z.string(),
  streamUrl: z.string(),
  logoUrl: z.string().nullable(),
  country: z.string().nullable(),
  tags: z.array(z.string()),
  codec: z.string().nullable(),
  bitrate: z.number().int().nullable(),
  isFavourite: z.boolean(),
  isOwn: z.boolean(),
  playedAt: z.string().nullable(),
});

const RadioStationsSchema = z.object({ stations: z.array(RadioStationSchema) });

const MyRadioSchema = z.object({
  favourites: z.array(RadioStationSchema),
  recent: z.array(RadioStationSchema),
  own: z.array(RadioStationSchema),
});

const RadioBrowseSchema = z.object({
  tags: z.array(z.string()),
  countries: z.array(z.object({ code: z.string(), name: z.string() })),
});

const NewRadioStationSchema = z.object({
  name: z.string().trim().min(1).max(200),
  streamUrl: z.string().url().max(2000),
  logoUrl: z.string().url().max(2000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
});

const RadioPlaylistSchema = z.object({
  text: z
    .string()
    .min(1)
    .max(512 * 1024),
});

const RadioNowPlayingSchema = z.object({ title: z.string().nullable() });

type RadioStation = z.infer<typeof RadioStationSchema>;

type MyRadio = z.infer<typeof MyRadioSchema>;

type RadioBrowse = z.infer<typeof RadioBrowseSchema>;

type NewRadioStation = z.infer<typeof NewRadioStationSchema>;

export type { MyRadio, NewRadioStation, RadioBrowse, RadioStation };

export {
  MyRadioSchema,
  NewRadioStationSchema,
  RadioBrowseSchema,
  RadioNowPlayingSchema,
  RadioPlaylistSchema,
  RadioStationSchema,
  RadioStationsSchema,
};
